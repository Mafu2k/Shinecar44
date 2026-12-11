import Link from "next/link";
import { SITE } from "@/data/site";
import { IconArrow, IconPhone } from "@/components/icons";

export function CtaBand({
  title = "Policz orientacyjną cenę dla swojego auta",
  text = "Zaznacz usługi, wybierz rozmiar auta i wyślij nam wycenę jednym kliknięciem. Oddzwonimy i potwierdzimy termin.",
  href = "/kalkulator",
}: {
  title?: string;
  text?: string;
  href?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-red text-white">
      <div
        aria-hidden="true"
        className="absolute inset-y-0 -right-24 w-2/3 bg-red-deep [clip-path:polygon(28%_0,100%_0,100%_100%,0_100%)]"
      />
      <div className="relative mx-auto grid max-w-7xl gap-8 px-5 py-16 md:grid-cols-[1.4fr_1fr] md:items-center md:px-8 md:py-20">
        <div>
          <h2 className="display text-4xl md:text-5xl">{title}</h2>
          <p className="mt-4 max-w-xl text-lg text-white/90">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3 md:justify-end">
          <Link href={href} className="btn btn-ink">
            Otwórz kalkulator <IconArrow />
          </Link>
          <a href={SITE.phoneHref} data-place="cta-band" className="btn bg-white text-ink hover:bg-wall-deep">
            <IconPhone /> Zadzwoń
          </a>
        </div>
      </div>
    </section>
  );
}
