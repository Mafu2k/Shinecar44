import { SHOP } from "@/content/shop";
import type { ShopBlock } from "@/lib/cms/home";
import { ShopTeaser } from "@/components/services/ShopTeaser";
import { HOME_BACKGROUND_CLASS } from "@/components/home/tone";

export function ShopSection({
  block,
  headingId,
  joinedWithPrevious,
}: {
  block: ShopBlock;
  headingId: string;
  joinedWithPrevious: boolean;
}) {
  return (
    <section
      aria-labelledby={headingId}
      className={`${HOME_BACKGROUND_CLASS[block.background]} ${joinedWithPrevious ? "pb-20 md:pb-28" : "py-20 md:py-28"}`}
    >
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <h2 id={headingId} className="sr-only">
          Sklep
        </h2>
        <ShopTeaser text={`${SHOP.lead} ${SHOP.tagline}`} campaign="strona-glowna" />
      </div>
    </section>
  );
}
