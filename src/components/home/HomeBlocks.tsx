import { Suspense } from "react";
import { headingIds, type HomeBlock } from "@/lib/cms/home";
import { AboutSection } from "@/components/home/blocks/AboutSection";
import { BannerSection } from "@/components/home/blocks/BannerSection";
import { CtaSection } from "@/components/home/blocks/CtaSection";
import { HeroSection } from "@/components/home/blocks/HeroSection";
import { ImageTextSection } from "@/components/home/blocks/ImageTextSection";
import { OffersSection } from "@/components/home/blocks/OffersSection";
import { ProjectsSection } from "@/components/home/blocks/ProjectsSection";
import { ReviewsSection } from "@/components/home/blocks/ReviewsSection";
import { ServicesSection } from "@/components/home/blocks/ServicesSection";
import { ShopSection } from "@/components/home/blocks/ShopSection";
import { TilesSection } from "@/components/home/blocks/TilesSection";
import { VoucherSection } from "@/components/home/blocks/VoucherSection";

export const FALLBACK_H1 = "Auto detailing w Knurowie";

export function HomeBlocks({ blocks }: { blocks: HomeBlock[] }) {
  const ids = headingIds(blocks);
  const heroIndex = blocks.findIndex((block) => block.type === "hero");

  return (
    <>
      {heroIndex === -1 ? <h1 className="sr-only">{FALLBACK_H1}</h1> : null}
      {blocks.map((block, i) => {
        const headingId = ids[i] ?? "";
        switch (block.type) {
          case "hero":
            return i === heroIndex ? <HeroSection key={block.id} block={block} priority={i === 0} /> : null;
          case "services":
            return <ServicesSection key={block.id} block={block} headingId={headingId} />;
          case "offers":
            return (
              <Suspense key={block.id} fallback={null}>
                <OffersSection block={block} headingId={headingId} />
              </Suspense>
            );
          case "about":
            return <AboutSection key={block.id} block={block} headingId={headingId} priority={i === 0} />;
          case "projects":
            return <ProjectsSection key={block.id} block={block} headingId={headingId} priority={i === 0} />;
          case "cta":
            return <CtaSection key={block.id} block={block} />;
          case "reviews":
            return <ReviewsSection key={block.id} block={block} headingId={headingId} />;
          case "voucher":
            return <VoucherSection key={block.id} block={block} headingId={headingId} />;
          case "shop":
            return (
              <ShopSection
                key={block.id}
                block={block}
                headingId={headingId}
                joinedWithPrevious={i > 0 && blocks[i - 1]!.background === block.background}
              />
            );
          case "tiles":
            return <TilesSection key={block.id} block={block} headingId={headingId} priority={i === 0} />;
          case "imageText":
            return <ImageTextSection key={block.id} block={block} headingId={headingId} priority={i === 0} />;
          case "banner":
            return <BannerSection key={block.id} block={block} headingId={headingId} priority={i === 0} />;
        }
      })}
    </>
  );
}
