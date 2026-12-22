import type { BannerBlock } from "@/lib/cms/home";
import { CmsPicture } from "@/components/CmsPicture";
import { BlockButton } from "@/components/home/BlockButton";
import { HOME_BACKGROUND_CLASS } from "@/components/home/tone";

export function BannerSection({ block, headingId, priority }: { block: BannerBlock; headingId: string; priority: boolean }) {
  return (
    <section aria-labelledby={headingId} className={`${HOME_BACKGROUND_CLASS[block.background]} py-16 md:py-24`}>
      <div className="mx-auto max-w-7xl md:px-8">
        <div className="relative isolate flex aspect-[4/5] flex-col justify-end md:aspect-[21/9] md:justify-center">
          <div className="absolute inset-0 -z-10 overflow-hidden bg-steel">
            <CmsPicture image={block.image} sizes="(min-width: 1280px) 1216px, 100vw" priority={priority} className="h-full w-full" />
            <div className="absolute inset-0 bg-linear-to-t from-void from-10% via-void/60 via-45% to-transparent to-80% md:bg-linear-to-r md:from-void md:from-0% md:via-void/60 md:via-35% md:to-transparent md:to-75%" />
          </div>
          <div className="max-w-2xl px-5 pt-24 pb-8 md:px-14 md:py-14">
            <h2 id={headingId} className="display text-4xl text-white md:text-6xl">
              {block.headline}
            </h2>
            {block.description ? <p className="mt-4 max-w-lg text-lg text-mist">{block.description}</p> : null}
            {block.button ? (
              <BlockButton link={block.button} className="btn btn-red mt-7" fallbackLabel="Zobacz szczegóły" place="baner" />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
