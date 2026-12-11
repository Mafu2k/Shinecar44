"use client";

import { useEffect } from "react";
import { track } from "@/lib/analytics";

export function ClickTracker() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a");
      const href = link?.getAttribute("href") ?? "";
      if (href.startsWith("tel:")) track("phone_click", { place: link?.dataset.place ?? "page" });
      else if (href.startsWith("mailto:")) track("email_click");
      else if (href.includes("sklep.shinecar44.pl")) track("shop_click", { place: link?.dataset.place ?? "page" });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return null;
}
