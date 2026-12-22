import Link from "next/link";
import { getCompanyData } from "@/lib/cms/company";
import type { Cta } from "@/lib/cms/schemas";
import { IconArrow, IconPhone } from "@/components/icons";

export async function OfferActions({
  cta,
  place,
  secondary = "btn-ghost",
}: {
  cta: Cta | null;
  place: string;
  secondary?: "btn-ghost" | "btn-ink";
}) {
  const { phoneHref } = await getCompanyData();
  const phone = (className: string) => (
    <a href={phoneHref} data-place={place} className={`btn ${className}`}>
      <IconPhone /> Zadzwoń
    </a>
  );

  if (!cta) return phone("btn-red");
  if (cta.kind === "telefon") {
    return (
      <a href={phoneHref} data-place={place} className="btn btn-red">
        <IconPhone /> {cta.label}
      </a>
    );
  }

  const label = (
    <>
      {cta.label} <IconArrow />
    </>
  );
  const main = cta.href.startsWith("/") ? (
    <Link href={cta.href} className="btn btn-red">
      {label}
    </Link>
  ) : cta.href.startsWith("https:") ? (
    <a href={cta.href} target="_blank" rel="noopener" data-place={place} className="btn btn-red">
      {label}
    </a>
  ) : (
    <a href={cta.href} data-place={place} className="btn btn-red">
      {label}
    </a>
  );

  return (
    <>
      {main}
      {phone(secondary)}
    </>
  );
}
