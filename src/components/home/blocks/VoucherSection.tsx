import Image from "next/image";
import Link from "next/link";
import { VOUCHER } from "@/content/voucher";
import type { VoucherBlock } from "@/lib/cms/home";
import { IconArrow } from "@/components/icons";
import { HOME_BACKGROUND_CLASS, toneFor } from "@/components/home/tone";

export function VoucherSection({ block, headingId }: { block: VoucherBlock; headingId: string }) {
  const tone = toneFor(block.background);
  return (
    <section aria-labelledby={headingId} className={`${HOME_BACKGROUND_CLASS[block.background]} py-20 md:py-28`}>
      <div className="mx-auto grid max-w-7xl gap-12 px-5 md:grid-cols-[1fr_1.1fr] md:items-center md:px-8">
        <Image
          src={VOUCHER.cover.src}
          alt="Okładka vouchera podarunkowego SHINE CAR 44"
          width={VOUCHER.cover.width}
          height={VOUCHER.cover.height}
          sizes="(min-width: 768px) 45vw, 100vw"
          className="w-full max-w-md -rotate-2 shadow-[0_30px_60px_-15px_rgb(0_0_0/0.7)]"
        />
        <div>
          <h2 id={headingId} className="display text-4xl md:text-5xl">
            Podaruj detailing
          </h2>
          <p className={`mt-5 max-w-lg text-lg ${tone.muted}`}>{VOUCHER.text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/kontakt?wiadomosc=voucher#formularz" className="btn btn-red">
              Zamów voucher
            </Link>
            <Link href="/voucher" className={`btn ${tone.secondaryButton}`}>
              Szczegóły <IconArrow />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
