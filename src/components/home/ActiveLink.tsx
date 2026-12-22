import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { isLinkActive, type CmsLink } from "@/lib/cms/link";

type Props = { link: CmsLink | null; render: (link: CmsLink | null) => ReactNode };

async function OfferWindow({ link, render }: Props & { link: CmsLink }) {
  await connection();
  return render(isLinkActive(link, new Date()) ? link : null);
}

export function ActiveLink({ link, render }: Props) {
  if (link?.kind !== "oferta") return render(link);
  return (
    <Suspense fallback={render(null)}>
      <OfferWindow link={link} render={render} />
    </Suspense>
  );
}
