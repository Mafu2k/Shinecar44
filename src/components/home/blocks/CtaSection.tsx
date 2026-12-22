import type { CtaBlock } from "@/lib/cms/home";
import { CtaBand } from "@/components/ui/CtaBand";

export function CtaSection({ block }: { block: CtaBlock }) {
  return (
    <CtaBand title={block.title} text={block.text} background={block.background === "sciana" ? "czerwone" : block.background} />
  );
}
