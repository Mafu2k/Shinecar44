"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { CATEGORIES, SERVICES, SIZE_IDS, SIZES, type ServiceId, type SizeId } from "@/data/services";
import { useCompanyData } from "@/components/company/CompanyDataProvider";
import { formatRange, formatTotal, priceFor, quoteTotal } from "@/lib/pricing";
import { applyChange, parseCalcParams, requiredBy, toCalcSearch, type CalcState } from "@/lib/selection";
import { buildQuoteText, saveQuote } from "@/lib/quote";
import { track } from "@/lib/analytics";
import { CATEGORY_ICON, IconChevron, IconLock, IconPhone, IconSend } from "@/components/icons";

export function Calculator() {
  const company = useCompanyData();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const state = useMemo(() => parseCalcParams(new URLSearchParams(searchParams.toString())), [searchParams]);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const [hint, setHint] = useState("");

  const locked = useMemo(() => requiredBy(state.checked), [state.checked]);
  const total = formatTotal(quoteTotal(state.checked, state.size));

  function commit(next: CalcState) {
    setHint("");
    window.history.replaceState(null, "", `${pathname}${toCalcSearch(next)}`);
  }

  function toggle(id: ServiceId) {
    if (locked.has(id)) return;
    commit({ ...state, checked: applyChange(state.checked, id, !state.checked.includes(id)) });
  }

  function setSize(size: SizeId) {
    commit({ ...state, size });
  }

  function sendQuote() {
    const text = buildQuoteText(state);
    if (!text) {
      setHint("Najpierw zaznacz usługi w kalkulatorze.");
      return;
    }
    saveQuote(text);
    track("calculator_quote", { items: state.checked.length });
    router.push("/kontakt#formularz");
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem] lg:items-start">
      <div>
        <fieldset>
          <legend className="heading text-xl">Rozmiar auta</legend>
          <div className="mt-4 grid grid-cols-3 gap-2" role="radiogroup">
            {SIZE_IDS.map((size) => {
              const active = state.size === size;
              return (
                <label
                  key={size}
                  className={`cursor-pointer border-2 px-3 py-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-red-hot ${
                    active ? "border-ink bg-ink text-white" : "border-ink/20 hover:border-ink/60"
                  }`}
                >
                  <input
                    type="radio"
                    name="rozmiar"
                    value={size}
                    checked={active}
                    onChange={() => setSize(size)}
                    className="sr-only"
                  />
                  <span className="heading block text-lg">{SIZES[size].label}</span>
                  <span className={`mt-1 block text-xs leading-snug ${active ? "text-mist" : "text-graphite"}`}>
                    {SIZES[size].desc}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-10 space-y-3">
          {CATEGORIES.map((cat) => {
            const Icon = CATEGORY_ICON[cat.id];
            const isOpen = !closed.has(cat.id);
            const count = cat.serviceIds.filter((id) => state.checked.includes(id)).length;
            return (
              <section key={cat.id} className="border border-ink/15 bg-white">
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`grupa-${cat.id}`}
                    onClick={() =>
                      setClosed((prev) => {
                        const next = new Set(prev);
                        if (next.has(cat.id)) next.delete(cat.id);
                        else next.add(cat.id);
                        return next;
                      })
                    }
                    className="flex w-full items-center gap-3 px-5 py-4 text-left"
                  >
                    <Icon className="text-2xl text-red" />
                    <span className="heading flex-1 text-lg">{cat.label}</span>
                    {cat.featured ? <span className="tag hidden sm:inline-flex">Popularne</span> : null}
                    {count ? <span className="tabular text-sm font-bold whitespace-nowrap text-red-deep">{count} wybr.</span> : null}
                    <IconChevron className={`text-xl transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                </h3>
                <ul id={`grupa-${cat.id}`} hidden={!isOpen} className="border-t border-ink/10">
                  {cat.serviceIds.map((id) => {
                    const svc = SERVICES[id];
                    const checked = state.checked.includes(id);
                    const lockedBy = locked.get(id);
                    const price = priceFor(id, state.size);
                    return (
                      <li key={id} className="border-b border-ink/10 last:border-b-0">
                        <label
                          className={`flex cursor-pointer gap-4 px-5 py-4 transition-colors ${
                            checked ? "bg-red/[0.06]" : "hover:bg-wall"
                          } ${lockedBy ? "cursor-not-allowed" : ""}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            aria-disabled={lockedBy ? true : undefined}
                            aria-describedby={`opis-${id}`}
                            onChange={() => toggle(id)}
                            className="mt-1 size-5 shrink-0 accent-red"
                          />
                          <span className="flex-1">
                            <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                              <span className="font-semibold">{svc.name}</span>
                              <span className="tabular text-sm font-semibold text-graphite">
                                {price ? formatRange(price) : "wycena indywidualna"}
                              </span>
                            </span>
                            <span id={`opis-${id}`} className="mt-1 block text-sm text-graphite">
                              {svc.desc}
                              {lockedBy ? (
                                <span className="mt-1 flex items-center gap-1.5 font-semibold text-red-deep">
                                  <IconLock /> wymagane przy: {lockedBy.map((t) => SERVICES[t].name).join(", ")}
                                </span>
                              ) : null}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
        <p className="mt-6 text-sm text-graphite">
          Interesuje cię usługa, której nie ma w kalkulatorze?{" "}
          <a href={company.phoneHref} className="font-semibold text-ink underline">Zadzwoń</a> lub{" "}
          <a href={company.emailHref} className="font-semibold text-ink underline">napisz do nas</a>, a przygotujemy
          indywidualną wycenę.
        </p>
      </div>

      <aside aria-labelledby="podsumowanie" className="bg-ink p-6 text-white lg:sticky lg:top-[calc(7rem+var(--bar-h,0px))] md:p-8">
        <h2 id="podsumowanie" className="heading scroll-mt-[calc(7rem+var(--bar-h,0px))] text-2xl">Podsumowanie</h2>
        <p className="mt-2 text-sm text-fog">Rozmiar auta: <span className="text-white">{SIZES[state.size].label}</span></p>
        <ul className="mt-5 space-y-3 border-y border-white/10 py-5 text-[0.95rem]" aria-live="polite">
          {state.checked.length === 0 ? (
            <li className="text-fog">Brak wybranych usług</li>
          ) : (
            state.checked.map((id) => {
              const p = priceFor(id, state.size);
              return (
                <li key={id} className="flex justify-between gap-4">
                  <span>
                    {SERVICES[id].name}
                    {locked.has(id) ? <span className="ml-2 text-xs text-fog">wymagane</span> : null}
                  </span>
                  <span className="tabular shrink-0 text-mist">{p ? formatRange(p) : "indyw."}</span>
                </li>
              );
            })
          )}
        </ul>
        <div className="mt-5 flex items-baseline justify-between gap-4">
          <span className="text-fog">Wycena</span>
          <output className="display tabular text-right text-3xl text-white" aria-live="polite">{total}</output>
        </div>
        <p className="mt-3 text-xs text-fog">
          Cena orientacyjna, zależna od rozmiaru auta. Dokładna wycena po oględzinach pojazdu.
        </p>
        <button type="button" onClick={sendQuote} className="btn btn-red mt-6 w-full">
          <IconSend /> Zapytaj o tę wycenę
        </button>
        <p role="status" className="mt-2 min-h-5 text-sm text-red-hot">{hint}</p>
        <a href={company.phoneHref} data-place="kalkulator" className="btn btn-ghost mt-1 w-full">
          <IconPhone /> Zadzwoń po wycenę
        </a>
      </aside>

      <div className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-[1fr_auto] items-center gap-3 border-t border-white/10 bg-ink py-2 pr-2 pl-5 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-white md:hidden">
        <a href="#podsumowanie" className="min-w-0">
          <span className="block text-xs text-fog">
            Wycena · {state.checked.length ? `${state.checked.length} usł.` : "nic nie wybrano"}
          </span>
          <span className="tabular block truncate font-bold">{total}</span>
        </a>
        <button type="button" onClick={sendQuote} disabled={!state.checked.length} className="btn btn-red px-5 disabled:opacity-50">
          Wyślij
        </button>
      </div>
    </div>
  );
}
