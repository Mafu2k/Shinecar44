import Link from "next/link";
import { REQUIRES, SERVICES, SIZE_IDS, SIZES, type Service } from "@/data/services";
import { formatRange, priceFor } from "@/lib/pricing";
import { calculatorHref } from "@/lib/selection";
import { IconArrow } from "@/components/icons";

function cell(service: Service, size: (typeof SIZE_IDS)[number]) {
  const p = priceFor(service.id, size);
  return p ? formatRange(p) : "wycena indywidualna";
}

function Requires({ service }: { service: Service }) {
  const req = REQUIRES[service.id];
  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-graphite">
      {req ? <span>wymaga: {req.map((id) => SERVICES[id].name).join(", ")}</span> : null}
      <Link href={calculatorHref([service.id])} className="inline-flex items-center gap-1 font-semibold text-red-deep hover:underline">
        {req ? "Pełny koszt w kalkulatorze" : "Policz w kalkulatorze"} <IconArrow />
      </Link>
    </div>
  );
}

export function PriceTable({ services }: { services: Service[] }) {
  return (
    <div>
      <table className="tabular hidden w-full border-collapse text-left md:table">
        <caption className="sr-only">Ceny orientacyjne według rozmiaru auta</caption>
        <thead>
          <tr className="border-b-2 border-ink text-sm uppercase tracking-[0.06em]">
            <th scope="col" className="py-3 pr-4 font-bold">Wariant</th>
            {SIZE_IDS.map((size) => (
              <th key={size} scope="col" className="w-40 py-3 pr-4 font-bold">
                {SIZES[size].label} auto
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {services.map((s) => (
            <tr key={s.id} className="border-b border-ink/15 align-top">
              <th scope="row" className="py-5 pr-6 font-normal">
                <span className="heading block text-xl">{s.name}</span>
                <span className="mt-1 block max-w-xl text-graphite">{s.desc}</span>
                <Requires service={s} />
              </th>
              {SIZE_IDS.map((size) => (
                <td key={size} className="py-5 pr-4 text-lg font-semibold whitespace-nowrap">
                  {cell(s, size)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="space-y-6 md:hidden">
        {services.map((s) => (
          <li key={s.id} className="border-t-2 border-ink pt-4">
            <h3 className="heading text-xl">{s.name}</h3>
            <p className="mt-1 text-graphite">{s.desc}</p>
            <dl className="tabular mt-3 grid grid-cols-3 gap-2 text-sm">
              {SIZE_IDS.map((size) => (
                <div key={size} className="bg-wall-deep px-2 py-2">
                  <dt className="text-graphite">{SIZES[size].label}</dt>
                  <dd className="font-bold">{cell(s, size)}</dd>
                </div>
              ))}
            </dl>
            <Requires service={s} />
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-graphite">
        Ceny orientacyjne. Dokładną wycenę podajemy po obejrzeniu auta. Rozmiary: małe to auta miejskie, średnie to
        hatchbacki, sedany i kombi, duże to SUV-y i auta terenowe.
      </p>
    </div>
  );
}
