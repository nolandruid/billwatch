import { CALENDAR_URL, formatSittingDate, type SittingStatus } from "@/lib/sitting-calendar";

function label(status: SittingStatus): string {
  switch (status.kind) {
    case "sitting":
      return `House sitting today · through ${formatSittingDate(status.through)}`;
    case "next":
      return `House sits next ${formatSittingDate(status.next)}`;
    case "break":
      return `House on break · returns ${formatSittingDate(status.next)}`;
  }
}

/** One-line House sitting status, linked to the official calendar so readers can check it. */
export function HouseSitting({ status }: { status: SittingStatus }) {
  return (
    <a
      href={CALENDAR_URL}
      target="_blank"
      rel="noreferrer"
      className="text-foreground/45 hover:text-brand inline-flex items-center gap-1.5 font-mono text-xs transition"
    >
      <span
        aria-hidden
        className={`inline-block h-1.5 w-1.5 rounded-full ${
          status.kind === "break" ? "bg-foreground/30" : "bg-commons"
        }`}
      />
      {label(status)}
    </a>
  );
}
