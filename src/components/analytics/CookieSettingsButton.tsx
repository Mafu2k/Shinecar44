"use client";

import * as CookieConsent from "vanilla-cookieconsent";

export function CookieSettingsButton({
  className = "cursor-pointer hover:text-white hover:underline",
}: {
  className?: string;
}) {
  return (
    <button type="button" onClick={() => CookieConsent.showPreferences()} className={className}>
      Ustawienia cookie
    </button>
  );
}
