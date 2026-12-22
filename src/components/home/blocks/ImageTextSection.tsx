import type { ImageTextBlock } from "@/lib/cms/home";
import { CmsPicture } from "@/components/CmsPicture";
import { BlockButton } from "@/components/home/BlockButton";
import { HOME_BACKGROUND_CLASS, toneFor } from "@/components/home/tone";

export function ImageTextSection({
  block,
  headingId,
  priority,
}: {
  block: ImageTextBlock;
  headingId: string;
  priority: boolean;
}) {
  const tone = toneFor(block.background);
  return (
    <section aria-labelledby={headingId} className={`${HOME_BACKGROUND_CLASS[block.background]} py-20 md:py-28`}>
      <div
        className={`mx-auto grid max-w-7xl gap-10 px-5 md:items-center md:gap-16 md:px-8 ${block.image ? "md:grid-cols-2" : ""}`}
      >
        {block.image ? (
          <div className={`aspect-[4/3] overflow-hidden bg-steel md:aspect-[4/5] ${block.side === "right" ? "md:order-last" : ""}`}>
            <CmsPicture
              image={block.image}
              sizes="(min-width: 768px) 50vw, 100vw"
              priority={priority}
              className="h-full w-full"
            />
          </div>
        ) : null}
        <div className={block.image ? "" : "max-w-3xl"}>
          <h2 id={headingId} className="display text-4xl md:text-5xl">
            {block.title}
          </h2>
          <div className={`prose-shine mt-6 max-w-xl text-lg ${tone.muted}`}>
            {block.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {block.button ? (
            <BlockButton
              link={block.button}
              className={`btn ${tone.light ? "btn-ink" : "btn-red"} mt-8`}
              fallbackLabel="Zobacz szczegóły"
              place="zdjecie-z-tekstem"
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
