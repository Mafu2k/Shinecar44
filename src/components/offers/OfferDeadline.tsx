import { daysLeft } from "@/lib/cms/schedule";
import { endsSoonLabel, formatDateWarsaw } from "@/lib/cms/format";

export function OfferDeadline({
  endsAt,
  now,
  tone = "dark",
  className = "",
}: {
  endsAt: string | null;
  now: Date;
  tone?: "dark" | "light";
  className?: string;
}) {
  if (endsAt === null) return null;
  const soon = endsSoonLabel(daysLeft(endsAt, now));
  return (
    <p className={`${tone === "dark" ? "text-fog" : "text-graphite"} ${className}`}>
      Do <time dateTime={endsAt}>{formatDateWarsaw(endsAt)}</time>
      {soon ? (
        <>
          ,{" "}
          <strong className={`font-semibold ${tone === "dark" ? "text-red-hot" : "text-red-deep"}`}>{soon}</strong>
        </>
      ) : null}
    </p>
  );
}
