import Link from "next/link";
import type { Metadata } from "next";
import { IconArrow } from "@/components/icons";

export const metadata: Metadata = { title: "Nie ma takiej strony", robots: { index: false } };

export default function NotFound() {
  return (
    <section className="flex min-h-[80svh] items-end bg-ink pt-32 pb-20">
      <div className="mx-auto w-full max-w-7xl px-5 md:px-8">
        <p className="display tabular text-[7rem] leading-none text-red sm:text-[11rem]">404</p>
        <h1 className="display mt-4 max-w-3xl text-4xl md:text-6xl">Tu nic nie lśni. Nie ma takiej strony.</h1>
        <p className="mt-5 max-w-xl text-lg text-mist">
          Link mógł się zmienić po przebudowie strony. Zacznij od listy usług albo policz cenę w kalkulatorze.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/uslugi" className="btn btn-red">Usługi <IconArrow /></Link>
          <Link href="/kalkulator" className="btn btn-ghost">Kalkulator</Link>
          <Link href="/" className="btn btn-ghost">Strona główna</Link>
        </div>
      </div>
    </section>
  );
}
