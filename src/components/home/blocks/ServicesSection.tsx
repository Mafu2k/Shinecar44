import Link from "next/link";
import type { ServicesBlock } from "@/lib/cms/home";
import { IconArrow } from "@/components/icons";
import { ServiceIndex } from "@/components/services/ServiceIndex";
import { HOME_BACKGROUND_CLASS } from "@/components/home/tone";

export function ServicesSection({ block, headingId }: { block: ServicesBlock; headingId: string }) {
  return (
    <section aria-labelledby={headingId} className={`${HOME_BACKGROUND_CLASS[block.background]} py-20 md:py-28`}>
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h2 id={headingId} className="display max-w-3xl text-4xl md:text-6xl">
            {block.title}
          </h2>
          <Link href="/kalkulator" className="inline-flex items-center gap-2 font-semibold text-mist hover:text-white">
            Pełny cennik <IconArrow />
          </Link>
        </div>
        <div className="mt-12">
          <ServiceIndex />
        </div>
      </div>
    </section>
  );
}
