import Link from "next/link";
import type { Offer } from "@/lib/cms/schemas";
import { CmsPicture } from "@/components/CmsPicture";
import { OfferPrice } from "@/components/offers/OfferPrice";
import { OfferDeadline } from "@/components/offers/OfferDeadline";
import { IconArrow } from "@/components/icons";

type HeadingLevel = "h2" | "h3";

function Photo({ offer, sizes, priority }: { offer: Offer; sizes: string; priority?: boolean }) {
  return (
    <div className="sweep relative aspect-[4/5] overflow-hidden bg-steel">
      <CmsPicture
        image={offer.image}
        sizes={sizes}
        priority={priority}
        className="h-full w-full transition-transform duration-700 group-hover:scale-[1.03]"
      />
      {offer.badge ? <span className="tag absolute top-4 left-4 max-w-[calc(100%-2rem)]">{offer.badge}</span> : null}
    </div>
  );
}

export function OfferCard({ offer, now, headingLevel = "h3" }: { offer: Offer; now: Date; headingLevel?: HeadingLevel }) {
  const Heading = headingLevel;
  return (
    <Link href={`/oferty/${offer.slug}`} className="group block">
      <Photo offer={offer} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" />
      <Heading className="heading mt-5 text-2xl transition-colors group-hover:text-red-hot">{offer.title}</Heading>
      <p className="mt-2 text-mist">{offer.teaser}</p>
      <OfferPrice price={offer.price} className="mt-4 text-2xl" />
      <OfferDeadline endsAt={offer.endsAt} now={now} className="mt-2 text-sm" />
    </Link>
  );
}

export function FeaturedOfferCard({
  offer,
  now,
  headingLevel = "h3",
  priority = false,
}: {
  offer: Offer;
  now: Date;
  headingLevel?: HeadingLevel;
  priority?: boolean;
}) {
  const Heading = headingLevel;
  return (
    <Link
      href={`/oferty/${offer.slug}`}
      className="group grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-center md:gap-14"
    >
      <Photo offer={offer} sizes="(min-width: 768px) 45vw, 100vw" priority={priority} />
      <div>
        <Heading className="display text-4xl transition-colors group-hover:text-red-hot md:text-6xl">{offer.title}</Heading>
        <p className="mt-5 max-w-xl text-lg text-mist">{offer.teaser}</p>
        <OfferPrice price={offer.price} className="mt-6 text-4xl md:text-5xl" />
        <OfferDeadline endsAt={offer.endsAt} now={now} className="mt-3" />
        <span className="btn btn-red mt-8">
          Zobacz ofertę <IconArrow />
        </span>
      </div>
    </Link>
  );
}
