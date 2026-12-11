import { shopLink } from "@/data/site";
import { IconArrow, IconBag } from "@/components/icons";

export function ShopTeaser({ text, campaign }: { text: string; campaign: string }) {
  return (
    <aside className="flex flex-col gap-5 border border-white/15 bg-coal p-6 sm:flex-row sm:items-center sm:justify-between md:p-8">
      <div className="flex gap-4">
        <IconBag className="mt-1 shrink-0 text-2xl text-red-hot" />
        <p className="max-w-xl text-mist">{text}</p>
      </div>
      <a
        href={shopLink(campaign)}
        target="_blank"
        rel="noopener"
        data-place={campaign}
        className="btn btn-ghost shrink-0"
      >
        Przejdź do sklepu <IconArrow />
      </a>
    </aside>
  );
}
