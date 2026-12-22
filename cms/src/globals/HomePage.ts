import type { BlocksFieldValidation, GlobalConfig } from "payload";
import { blocks as blocksValidation } from "payload/shared";
import { canReadPublishedForSite, canReadVersions, isEditor } from "../access";
import { AboutBlock } from "../blocks/About";
import { BannerBlock } from "../blocks/Banner";
import { CtaBlock } from "../blocks/Cta";
import { HERO_BLOCK_SLUG, HeroBlock } from "../blocks/Hero";
import { ImageTextBlock } from "../blocks/ImageText";
import { OffersBlock } from "../blocks/Offers";
import { ProjectsBlock } from "../blocks/Projects";
import { ReviewsBlock } from "../blocks/Reviews";
import { ServicesBlock } from "../blocks/Services";
import { ShopBlock } from "../blocks/Shop";
import { TilesBlock } from "../blocks/Tiles";
import { VoucherBlock } from "../blocks/Voucher";
import { seoField } from "../fields/seo";
import { DOCUMENT_PATHS } from "../lib/preview";
import { notifyGlobalHook } from "../hooks/notify-site";
import { publishedGlobalForSite } from "../hooks/site-published-only";

export { HERO_TITLE_LINES_MESSAGE } from "../blocks/Hero";

export const HOME_SLUG = "strona-glowna";
export const HERO_SINGLE_MESSAGE = "Nagłówek główny może być tylko jeden.";

const validateBlocks: BlocksFieldValidation = (value, options) => {
  if (Array.isArray(value)) {
    const heroes = value.filter((block) => (block as { blockType?: string }).blockType === HERO_BLOCK_SLUG);
    if (heroes.length > 1) return HERO_SINGLE_MESSAGE;
  }
  return blocksValidation(value, options);
};

const notify = notifyGlobalHook(["strona-glowna"]);

export const HomePage: GlobalConfig = {
  slug: HOME_SLUG,
  label: "Strona główna",
  versions: { drafts: { autosave: { interval: 800 } }, max: 30 },
  admin: {
    description:
      "Sekcje strony głównej od góry do dołu. Przeciągnij, aby zmienić kolejność. Ukryta sekcja zostaje w układzie, ale nie pokazuje się na stronie.",
  },
  hooks: {
    beforeRead: [publishedGlobalForSite],
    beforeChange: [notify.beforeChange],
    afterChange: [notify.afterChange],
  },
  access: {
    read: canReadPublishedForSite,
    readVersions: canReadVersions,
    update: isEditor,
  },
  fields: [
    {
      name: "bloki",
      type: "blocks",
      label: "Sekcje strony",
      labels: { singular: "sekcję", plural: "Sekcje" },
      required: true,
      minRows: 1,
      maxRows: 20,
      validate: validateBlocks,
      admin: {
        description: "Od 1 do 20 sekcji. Nagłówek główny może wystąpić tylko raz. Kliknij sekcję, aby ją rozwinąć.",
        initCollapsed: true,
      },
      blocks: [
        HeroBlock,
        ServicesBlock,
        OffersBlock,
        AboutBlock,
        ProjectsBlock,
        CtaBlock,
        ReviewsBlock,
        VoucherBlock,
        ShopBlock,
        TilesBlock,
        ImageTextBlock,
        BannerBlock,
      ],
    },
    seoField({ path: DOCUMENT_PATHS["strona-glowna"] }),
  ],
};
