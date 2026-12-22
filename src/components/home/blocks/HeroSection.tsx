import Image from "next/image";
import { Fragment, type CSSProperties } from "react";
import { getCompanyData } from "@/lib/cms/company";
import type { HeroBlock } from "@/lib/cms/home";
import { IconPin } from "@/components/icons";
import { BlockButton } from "@/components/home/BlockButton";
import { HOME_BACKGROUND_CLASS } from "@/components/home/tone";

const BUTTON_CLASS = ["btn btn-red", "btn btn-ghost"];

export async function HeroSection({ block, priority }: { block: HeroBlock; priority: boolean }) {
  const { address } = await getCompanyData();
  const largest = block.image.sizes.at(-1);
  const lines = block.title.split("\n");
  const position = {
    "--hero-pos": block.imagePosition.mobile,
    "--hero-pos-md": block.imagePosition.desktop,
  } as CSSProperties;

  return (
    <section
      className={`relative isolate flex min-h-[calc(100svh-var(--bar-h,0px))] flex-col justify-end overflow-hidden ${HOME_BACKGROUND_CLASS[block.background]}`}
    >
      <Image
        src={largest?.url ?? block.image.url}
        alt={block.image.alt}
        fill
        priority={priority}
        sizes="100vw"
        style={position}
        className="-z-20 object-cover object-(--hero-pos) md:object-(--hero-pos-md)"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-void via-void/70 to-void/20 md:bg-linear-to-r md:from-void md:via-void/75 md:to-transparent" />
      <div aria-hidden="true" className="inspection-light" />

      <div className="mx-auto w-full max-w-7xl px-5 pt-32 pb-28 md:px-8 md:pb-16">
        <h1 className="wrap-long max-w-4xl">
          <span className="display block text-[3.1rem] sm:text-7xl lg:text-[6rem]">
            {lines.map((line, i) => (
              <Fragment key={i}>
                {i > 0 ? <br /> : null}
                {line}
              </Fragment>
            ))}
          </span>
          {block.subtitle ? (
            <span className="heading mt-5 block text-xl text-mist md:text-2xl">{block.subtitle}</span>
          ) : null}
        </h1>
        {block.description ? <p className="mt-5 max-w-xl text-lg text-mist">{block.description}</p> : null}
        {block.buttons.length > 0 ? (
          <div className="mt-8 flex flex-wrap gap-3">
            {block.buttons.map((link, i) => (
              <BlockButton
                key={`${i}-${link.kind}`}
                link={link}
                className={BUTTON_CLASS[i] ?? "btn btn-ghost"}
                fallbackLabel="Zobacz szczegóły"
                place="hero"
              />
            ))}
          </div>
        ) : null}
        <p className="mt-8 flex items-center gap-2 text-sm text-fog">
          <IconPin className="text-red-hot" /> {address.streetShort}, {address.city}
        </p>
      </div>
    </section>
  );
}
