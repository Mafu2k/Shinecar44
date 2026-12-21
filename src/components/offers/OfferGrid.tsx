import type { Offer } from "@/lib/cms/schemas";
import { FeaturedOfferCard, OfferCard } from "@/components/offers/OfferCard";

export function OfferGrid({
  offers,
  now,
  headingLevel = "h3",
  priority = false,
}: {
  offers: Offer[];
  now: Date;
  headingLevel?: "h2" | "h3";
  priority?: boolean;
}) {
  const [first, ...rest] = offers;
  if (!first) return null;
  return (
    <div className="space-y-16 md:space-y-20">
      <FeaturedOfferCard offer={first} now={now} headingLevel={headingLevel} priority={priority} />
      {rest.length ? (
        <ul className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((offer) => (
            <li key={offer.id}>
              <OfferCard offer={offer} now={now} headingLevel={headingLevel} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
