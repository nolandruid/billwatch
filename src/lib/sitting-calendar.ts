/**
 * House of Commons sitting calendar.
 *
 * The House publishes its calendar (set under Standing Order 28(2)(b)) at
 * ourcommons.ca/en/sitting-calendar/<year>. Each sitting day is marked in the page as
 * `<td class="YYYY-MM-DD chamber-meeting">`, so we read those cells rather than keeping our
 * own copy. The House updates the page when it adopts a special order, and the next year's
 * calendar is published in advance. The site therefore stays current without anyone
 * editing dates by hand.
 *
 * All knowledge of the page's markup lives in `parseSittingDays`: if the House changes its
 * HTML, that is the only function to update.
 */

const CALENDAR_BASE = "https://www.ourcommons.ca/en/sitting-calendar";
export const CALENDAR_URL = CALENDAR_BASE;
const USER_AGENT = "BillWatch/0.1 (+https://billwatch.ca)";
const CACHE_SECONDS = 86_400; // 1 day; the calendar rarely changes
const TIMEOUT_MS = 3_000; // never let a slow House site hold up the homepage
const TIME_ZONE = "America/Toronto"; // Parliament's time zone

/** A gap longer than this between sitting days (a long weekend is 4) counts as a break. */
const MAX_GAP_DAYS = 4;

/** Extract the sitting days (ISO `YYYY-MM-DD`, sorted, unique) from a calendar page. */
export function parseSittingDays(html: string): string[] {
  const days = new Set<string>();
  for (const m of html.matchAll(/class="(\d{4}-\d{2}-\d{2})\s+chamber-meeting\b/g)) {
    days.add(m[1]);
  }
  return [...days].sort();
}

async function fetchYear(year: number): Promise<string[]> {
  try {
    const res = await fetch(`${CALENDAR_BASE}/${year}`, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      next: { revalidate: CACHE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return [];
    // Keep only dates in the year we asked for, in case the page also shows other years.
    return parseSittingDays(await res.text()).filter((d) => d.startsWith(`${year}-`));
  } catch {
    return [];
  }
}

/** Today's date in Ottawa as `YYYY-MM-DD`. */
export function todayInOttawa(now: Date = new Date()): string {
  // en-CA formats dates as YYYY-MM-DD.
  return now.toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
}

/**
 * Sitting days for this year and next. Next year matters in December, when the House rises
 * for the holidays and the return date is in January. Returns [] if the House site is
 * unreachable, so callers can simply hide the calendar.
 */
export async function fetchSittingDays(today: string = todayInOttawa()): Promise<string[]> {
  const year = Number(today.slice(0, 4));
  const [thisYear, nextYear] = await Promise.all([fetchYear(year), fetchYear(year + 1)]);
  return [...thisYear, ...nextYear];
}

/**
 * The sitting period around `today`: a run of sitting days with no break week inside it.
 * `kind` is "sitting" when today falls within the period (weekends included) and "break"
 * when the House is between periods and `start` is when it returns.
 */
export interface SittingStatus {
  kind: "sitting" | "break";
  start: string;
  end: string;
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Group sitting days into periods, splitting wherever the gap is longer than a long weekend. */
export function sittingPeriods(days: string[]): { start: string; end: string }[] {
  const periods: { start: string; end: string }[] = [];
  for (const day of [...new Set(days)].sort()) {
    const last = periods.at(-1);
    if (last && daysBetween(last.end, day) <= MAX_GAP_DAYS) last.end = day;
    else periods.push({ start: day, end: day });
  }
  return periods;
}

/** The current or next sitting period relative to `today`, or null if none is known. */
export function sittingStatus(days: string[], today: string): SittingStatus | null {
  const period = sittingPeriods(days).find((p) => p.end >= today);
  if (!period) return null;
  return { kind: period.start <= today ? "sitting" : "break", ...period };
}

/** "Nov 30" for an ISO date, without time-zone drift. */
export function formatSittingDate(iso: string): string {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-CA", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  });
}
