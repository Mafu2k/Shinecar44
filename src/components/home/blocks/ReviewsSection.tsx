import type { ReviewsBlock } from "@/lib/cms/home";
import { Reviews } from "@/components/reviews/Reviews";

export function ReviewsSection({ block, headingId }: { block: ReviewsBlock; headingId: string }) {
  return (
    <Reviews
      headingId={headingId}
      sectionId={headingId.replace(/-tytul/, "")}
      background={block.background === "czerwone" ? "sciana" : block.background}
    />
  );
}
