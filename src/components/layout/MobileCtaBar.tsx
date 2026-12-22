"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCompanyData } from "@/components/company/CompanyDataProvider";
import { IconPhone } from "@/components/icons";

export function MobileCtaBar() {
  const { phoneHref } = useCompanyData();
  if (usePathname() === "/kalkulator") return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 border-t border-white/10 bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden">
      <a href={phoneHref} data-place="pasek-mobilny" className="flex h-14 items-center justify-center gap-2 bg-red font-bold text-white">
        <IconPhone />
        Zadzwoń
      </a>
      <Link href="/kalkulator" className="flex h-14 items-center justify-center font-bold text-white">
        Sprawdź cenę
      </Link>
    </div>
  );
}
