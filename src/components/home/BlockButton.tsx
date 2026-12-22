import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { companyHref } from "@/content/company";
import { getCompanyData } from "@/lib/cms/company";
import { isLinkActive, type CmsLink } from "@/lib/cms/link";
import { IconArrow, IconPhone } from "@/components/icons";

type Props = {
  link: CmsLink;
  className: string;
  fallbackLabel: string;
  place?: string;
};

const DEFAULT_LABEL: Partial<Record<CmsLink["kind"], string>> = { telefon: "Zadzwoń", oferta: "Zobacz ofertę" };

function buttonContent({ link, fallbackLabel }: Props): ReactNode {
  const label = link.label ?? DEFAULT_LABEL[link.kind] ?? fallbackLabel;
  return link.kind === "telefon" ? (
    <>
      <IconPhone /> {label}
    </>
  ) : (
    <>
      {label} <IconArrow />
    </>
  );
}

function ButtonView(props: Props) {
  const { link, className, place } = props;
  if (link.href.startsWith("/")) {
    return (
      <Link href={link.href} className={className}>
        {buttonContent(props)}
      </Link>
    );
  }
  return (
    <a href={link.href} data-place={link.kind === "telefon" ? place : undefined} className={className}>
      {buttonContent(props)}
    </a>
  );
}

function ButtonPlaceholder(props: Props) {
  return (
    <span aria-hidden="true" className={`${props.className} invisible`}>
      {buttonContent(props)}
    </span>
  );
}

async function OfferButton(props: Props) {
  await connection();
  return isLinkActive(props.link, new Date()) ? <ButtonView {...props} /> : <ButtonPlaceholder {...props} />;
}

async function PhoneButton(props: Props) {
  const { phoneHref } = await getCompanyData();
  return <ButtonView {...props} link={{ ...props.link, href: companyHref(props.link.href, phoneHref) }} />;
}

export function BlockButton(props: Props) {
  if (props.link.kind === "telefon") return <PhoneButton {...props} />;
  if (props.link.kind !== "oferta") return <ButtonView {...props} />;
  return (
    <Suspense fallback={<ButtonPlaceholder {...props} />}>
      <OfferButton {...props} />
    </Suspense>
  );
}
