import Link from "next/link";
import { connection } from "next/server";
import type { OffersBlock } from "@/lib/cms/home";
import { getActiveOffers } from "@/lib/cms/offers";
import { IconArrow } from "@/components/icons";
import { OfferGrid } from "@/components/offers/OfferGrid";
import { HOME_BACKGROUND_CLASS } from "@/components/home/tone";

export async function OffersSection({ block, headingId }: { block: OffersBlock; headingId: string }) {
  await connection();
  const now = new Date();
  const offers = (await getActiveOffers(now)).filter((offer) => offer.featured).slice(0, block.count);
  if (offers.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className={`${HOME_BACKGROUND_CLASS[block.background]} py-20 md:py-28`}>
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 id={headingId} className="display text-4xl md:text-6xl">
            {block.title}
          </h2>
          <Link href="/oferty" className="inline-flex items-center gap-2 font-semibold text-mist hover:text-white">
            Wszystkie oferty <IconArrow />
          </Link>
        </div>
        <div className="mt-12">
          <OfferGrid offers={offers} now={now} />
        </div>
      </div>
    </section>
  );
}
