import { CALENDAR_URL, formatSittingDate, type SittingStatus } from "@/lib/sitting-calendar";

/** House sitting period as a pill, linked to the official calendar so readers can check it. */
export function HouseSitting({ status }: { status: SittingStatus }) {
  const sitting = status.kind === "sitting";
  const range = `${formatSittingDate(status.start)} – ${formatSittingDate(status.end)}, ${status.end.slice(0, 4)}`;
  return (
    <a
      href={CALENDAR_URL}
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-2 px-4 py-1.5 text-sm font-medium transition hover:shadow-sm sm:text-base ${
        sitting ? "bg-commons-soft text-commons" : "bg-background text-brand-darker"
      }`}
    >
      <span
        aria-hidden
        className={`inline-block h-2 w-2 rounded-full ${sitting ? "bg-commons" : "bg-cerise"}`}
      />
      {sitting ? (
        <span>
          House sitting <span className="font-semibold">{range}</span>
        </span>
      ) : (
        <span>
          House on break · next sitting <span className="font-semibold">{range}</span>
        </span>
      )}
    </a>
  );
}
