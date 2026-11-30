import { describe, it, expect } from "vitest";
import {
  formatSittingDate,
  parseSittingDays,
  sittingPeriods,
  sittingStatus,
  todayInOttawa,
} from "@/lib/sitting-calendar";

// Shaped like ourcommons.ca's calendar cells: sitting days carry `chamber-meeting`.
const html = `
  <td valign="top" class="2026-11-06 chamber-meeting"><span>6</span></td>
  <td valign="top" class="adjournment-tabling "><span>9</span></td>
  <td valign="top" class="2026-11-02 chamber-meeting"><span>2</span></td>
  <td valign="top" class="2026-11-02 chamber-meeting"><span>2</span></td>
  <td><span>10</span></td>
`;

describe("parseSittingDays", () => {
  it("returns the sorted, unique sitting days and ignores other cells", () => {
    expect(parseSittingDays(html)).toEqual(["2026-11-02", "2026-11-06"]);
  });
  it("returns [] when the page has no sitting days", () => {
    expect(parseSittingDays("<html></html>")).toEqual([]);
  });
});

// Fall 2026: sat Nov 2-6, break week Nov 9-13, sat Nov 16 - Dec 11, back Jan 25.
const weekdays = (from: string, to: string) => {
  const out: string[] = [];
  for (let d = new Date(`${from}T00:00:00Z`); d <= new Date(`${to}T00:00:00Z`); ) {
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) out.push(d.toISOString().slice(0, 10));
    d = new Date(d.getTime() + 86_400_000);
  }
  return out;
};
const days = [
  ...weekdays("2026-11-02", "2026-11-06"),
  ...weekdays("2026-11-16", "2026-12-11"),
  ...weekdays("2027-01-25", "2027-01-29"),
];

describe("sittingPeriods", () => {
  it("splits at break weeks but not at weekends", () => {
    expect(sittingPeriods(days)).toEqual([
      { start: "2026-11-02", end: "2026-11-06" },
      { start: "2026-11-16", end: "2026-12-11" },
      { start: "2027-01-25", end: "2027-01-29" },
    ]);
  });
});

describe("sittingStatus", () => {
  const fall = { start: "2026-11-16", end: "2026-12-11" };
  it("gives the current period on a sitting day", () => {
    expect(sittingStatus(days, "2026-11-30")).toEqual({ kind: "sitting", ...fall });
  });
  it("still counts a weekend inside the period as sitting", () => {
    expect(sittingStatus(days, "2026-11-29")).toEqual({ kind: "sitting", ...fall });
  });
  it("gives the next period during a break week", () => {
    expect(sittingStatus(days, "2026-11-10")).toEqual({ kind: "break", ...fall });
  });
  it("counts the weekend after a period ends as the break", () => {
    expect(sittingStatus(days, "2026-11-07")).toEqual({ kind: "break", ...fall });
  });
  it("looks into next year over the holidays", () => {
    expect(sittingStatus(days, "2026-12-20")).toEqual({
      kind: "break",
      start: "2027-01-25",
      end: "2027-01-29",
    });
  });
  it("returns null when no future sitting is known", () => {
    expect(sittingStatus(days, "2027-02-01")).toBeNull();
    expect(sittingStatus([], "2026-11-30")).toBeNull();
  });
});

describe("todayInOttawa", () => {
  it("uses Ottawa's date, not UTC's", () => {
    // 02:00 UTC on Nov 30 is still the evening of Nov 29 in Ottawa.
    expect(todayInOttawa(new Date("2026-11-30T02:00:00Z"))).toBe("2026-11-29");
  });
});

describe("formatSittingDate", () => {
  it("formats an ISO date without shifting the day", () => {
    expect(formatSittingDate("2026-11-30")).toMatch(/Nov\.? 30/);
  });
});
