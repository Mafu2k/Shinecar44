"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { legacyHashTarget } from "@/lib/legacy-hash";

export function LegacyHashRedirect() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (pathname !== "/") return;
    const target = legacyHashTarget(window.location.hash);
    if (target && target !== "/") router.replace(target);
  }, [pathname, router]);

  return null;
}
