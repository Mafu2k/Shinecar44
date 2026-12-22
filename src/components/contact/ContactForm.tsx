"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { useCompanyData } from "@/components/company/CompanyDataProvider";
import { clearQuote, readQuote, subscribeQuote } from "@/lib/quote";
import { track } from "@/lib/analytics";
import { initialContactMessage } from "@/lib/contact";
import { IconClose, IconSend } from "@/components/icons";

const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
const WEB3FORMS_KEY = "735ed9fb-b8d4-4acb-bd8c-540056e0c0c9";

type Status = { kind: "idle" } | { kind: "sending" } | { kind: "ok" } | { kind: "error"; message: string };

const field =
  "mt-2 block w-full border-2 border-ink/15 bg-white px-4 py-3 text-ink placeholder:text-graphite/70 focus:border-ink focus:outline-none";

export function ContactForm({ voucherMessage }: { voucherMessage?: string }) {
  const topic = useSearchParams().get("wiadomosc");
  return <ContactFormFields key={topic ?? ""} initialMessage={initialContactMessage(topic, voucherMessage)} />;
}

function ContactFormFields({ initialMessage }: { initialMessage: string }) {
  const { phone } = useCompanyData();
  const quote = useSyncExternalStore(subscribeQuote, readQuote, () => "");
  const [message, setMessage] = useState(initialMessage);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setStatus({ kind: "sending" });
    try {
      const response = await fetch(WEB3FORMS_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          ...data,
          access_key: WEB3FORMS_KEY,
          subject: "Nowe zapytanie ze strony Shine Car 44",
          from_name: "Formularz Shine Car 44",
          "Wycena z kalkulatora": quote || "Klient nie skorzystał z kalkulatora.",
        }),
      });
      const body = (await response.json().catch(() => ({}))) as { success?: boolean; message?: string };
      if (response.ok && body.success) {
        setStatus({ kind: "ok" });
        track("form_submit", { with_quote: quote ? 1 : 0 });
        form.reset();
        setMessage("");
        clearQuote();
      } else {
        setStatus({ kind: "error", message: `Nie udało się wysłać. Zadzwoń: ${phone}.` });
      }
    } catch {
      setStatus({ kind: "error", message: `Brak połączenia. Spróbuj ponownie lub zadzwoń: ${phone}.` });
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <input type="checkbox" name="botcheck" className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block font-semibold">
          Imię i nazwisko <span className="text-red-deep">*</span>
          <input name="name" type="text" required autoComplete="name" className={field} />
        </label>
        <label className="block font-semibold">
          Telefon <span className="text-red-deep">*</span>
          <input name="phone" type="tel" required autoComplete="tel" inputMode="tel" className={field} />
        </label>
      </div>
      <label className="block font-semibold">
        E-mail <span className="font-normal text-graphite">(opcjonalnie)</span>
        <input name="email" type="email" autoComplete="email" className={field} />
      </label>
      <label className="block font-semibold">
        Wiadomość <span className="text-red-deep">*</span>
        <textarea
          name="message"
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Marka i model auta, czego potrzebujesz, kiedy pasuje ci termin"
          className={`${field} resize-y`}
        />
      </label>

      {quote ? (
        <div className="border-2 border-ink bg-white p-4">
          <div className="flex items-start justify-between gap-4">
            <p className="font-semibold">Dołączamy wycenę z kalkulatora</p>
            <button
              type="button"
              onClick={clearQuote}
              className="inline-flex items-center gap-1 text-sm text-graphite hover:text-ink"
            >
              <IconClose /> Usuń
            </button>
          </div>
          <pre className="tabular mt-2 font-sans text-sm whitespace-pre-wrap text-graphite">{quote}</pre>
        </div>
      ) : (
        <p className="text-sm text-graphite">
          Chcesz dołączyć wycenę? <Link href="/kalkulator" className="font-semibold text-ink underline">Policz ją w kalkulatorze</Link>.
        </p>
      )}

      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required className="mt-0.5 size-5 shrink-0 accent-red" />
        <span>
          Wyrażam zgodę na przetwarzanie moich danych w celu odpowiedzi na zapytanie.{" "}
          <Link href="/polityka-prywatnosci" className="underline">Polityka prywatności</Link>
        </span>
      </label>

      <button type="submit" disabled={status.kind === "sending"} className="btn btn-red disabled:opacity-60">
        <IconSend /> {status.kind === "sending" ? "Wysyłanie…" : "Wyślij zapytanie"}
      </button>
      <p role="status" aria-live="polite" className="min-h-6 font-semibold">
        {status.kind === "ok" ? <span className="text-ink">Dziękujemy! Wiadomość wysłana, odezwiemy się wkrótce.</span> : null}
        {status.kind === "error" ? <span className="text-red-deep">{status.message}</span> : null}
      </p>
    </form>
  );
}
