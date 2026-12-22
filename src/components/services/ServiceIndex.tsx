import Link from "next/link";
import { CATEGORY_PAGE, type CategoryId, type ServicePageSlug } from "@/data/services";
import { servicesOnPage } from "@/content/service-pages";
import { getServicePages } from "@/lib/cms/service-pages";
import { priceSpanAcrossSizes } from "@/lib/pricing";
import { CATEGORY_ICON, IconArrow } from "@/components/icons";

const PAGE_CATEGORY = Object.fromEntries(
  Object.entries(CATEGORY_PAGE).map(([cat, page]) => [page, cat as CategoryId]),
) as Record<string, CategoryId>;

function fromPrice(slug: ServicePageSlug): string {
  const mins = servicesOnPage(slug)
    .map((s) => priceSpanAcrossSizes(s.id)?.min)
    .filter((n): n is number => typeof n === "number");
  return mins.length ? `od ${Math.min(...mins)} zł` : "wycena indywidualna";
}

export async function ServiceIndex({ headingLevel = "h3" }: { headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  const pages = await getServicePages();
  return (
    <ul className="border-t border-white/15">
      {pages.map((page) => {
        const Icon = CATEGORY_ICON[PAGE_CATEGORY[page.slug] ?? "zestawy"];
        return (
          <li key={page.slug} className="border-b border-white/15">
            <Link
              href={`/uslugi/${page.slug}`}
              className="sweep group grid grid-cols-[auto_1fr_auto] items-center gap-x-5 gap-y-1 py-6 md:grid-cols-[auto_minmax(0,22rem)_1fr_auto_auto] md:gap-x-8 md:py-8"
            >
              <Icon className="text-3xl text-red-hot transition-transform duration-500 group-hover:-rotate-12" />
              <Heading className="display text-2xl transition-colors group-hover:text-red-hot sm:text-3xl md:text-4xl">
                {page.navLabel}
              </Heading>
              <IconArrow className="text-2xl transition-transform duration-300 group-hover:translate-x-1 md:order-last" />
              <p className="col-span-3 text-mist md:col-span-1 md:line-clamp-2">{page.lead}</p>
              <p className="tabular col-span-3 font-semibold whitespace-nowrap text-white md:col-span-1">
                {fromPrice(page.slug)}
              </p>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
