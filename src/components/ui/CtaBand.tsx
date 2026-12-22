import Link from "next/link";
import { HOME } from "@/content/home";
import { getCompanyData } from "@/lib/cms/company";
import { IconArrow, IconPhone } from "@/components/icons";

const BACKGROUND = { czerwone: "bg-red", ciemne: "bg-ink", czarne: "bg-void" } as const;

export async function CtaBand({
  title = HOME.cta.title,
  text = HOME.cta.text,
  href = "/kalkulator",
  background = "czerwone",
}: {
  title?: string;
  text?: string;
  href?: string;
  background?: keyof typeof BACKGROUND;
}) {
  const red = background === "czerwone";
  const { phoneHref } = await getCompanyData();
  return (
    <section className={`relative overflow-hidden ${BACKGROUND[background]} text-white`}>
      {red ? (
        <div
          aria-hidden="true"
          className="absolute inset-y-0 -right-24 w-2/3 bg-red-deep [clip-path:polygon(28%_0,100%_0,100%_100%,0_100%)]"
        />
      ) : null}
      <div className="relative mx-auto grid max-w-7xl gap-8 px-5 py-16 md:grid-cols-[1.4fr_1fr] md:items-center md:px-8 md:py-20">
        <div>
          <h2 className="display text-4xl md:text-5xl">{title}</h2>
          <p className={`mt-4 max-w-xl text-lg ${red ? "text-white/90" : "text-mist"}`}>{text}</p>
        </div>
        <div className="flex flex-wrap gap-3 md:justify-end">
          <Link href={href} className={`btn ${red ? "btn-ink" : "btn-red"}`}>
            Otwórz kalkulator <IconArrow />
          </Link>
          <a href={phoneHref} data-place="cta-band" className="btn bg-white text-ink hover:bg-wall-deep">
            <IconPhone /> Zadzwoń
          </a>
        </div>
      </div>
    </section>
  );
}
