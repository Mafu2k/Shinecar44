import type { AboutBlock } from "@/lib/cms/home";
import { CmsPicture } from "@/components/CmsPicture";
import { IconCheck } from "@/components/icons";
import { BlockButton } from "@/components/home/BlockButton";
import { HOME_BACKGROUND_CLASS, toneFor } from "@/components/home/tone";

function dot(text: string): string | null {
  return /[.!?…:]$/.test(text) ? null : ".";
}

export function AboutSection({ block, headingId, priority }: { block: AboutBlock; headingId: string; priority: boolean }) {
  const tone = toneFor(block.background);
  return (
    <section aria-labelledby={headingId} className={`${HOME_BACKGROUND_CLASS[block.background]} overflow-hidden`}>
      <div
        className={`mx-auto grid max-w-7xl gap-12 px-5 py-20 md:items-center md:px-8 md:py-28 ${block.image ? "md:grid-cols-2" : ""}`}
      >
        {block.image ? (
          <div className="relative order-last md:order-first">
            <CmsPicture
              image={block.image}
              sizes="(min-width: 768px) 50vw, 100vw"
              priority={priority}
              className="w-full shadow-[0_30px_60px_-20px_rgb(0_0_0/0.45)]"
            />
          </div>
        ) : null}
        <div>
          <h2 id={headingId} className="display text-4xl md:text-5xl">
            {block.title}
          </h2>
          <div className={`prose-shine mt-6 max-w-xl text-lg ${tone.muted}`}>
            {block.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {block.pillars.length > 0 ? (
            <ul className="mt-8 space-y-3">
              {block.pillars.map((p, i) => (
                <li key={i} className="flex gap-3">
                  <IconCheck className={`mt-1 shrink-0 text-xl ${tone.light ? "text-red" : "text-red-hot"}`} />
                  <span>
                    <strong>
                      {p.title}
                      {dot(p.title)}
                    </strong>
                    {p.text ? (
                      <>
                        {" "}
                        {p.text}
                        {dot(p.text)}
                      </>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          {block.button ? (
            <BlockButton
              link={block.button}
              className={`btn ${tone.light ? "btn-ink" : "btn-red"} mt-8`}
              fallbackLabel="Poznaj nas"
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
