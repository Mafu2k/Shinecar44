import { signRevalidation } from "./sign";

export async function notifySite(tags: string[]): Promise<void> {
  const siteUrl = process.env.SITE_URL;
  const secret = process.env.REVALIDATE_SECRET;
  if (!siteUrl || !secret) {
    console.warn("[panel] Brak SITE_URL lub REVALIDATE_SECRET: strona nie została powiadomiona o zmianie.");
    return;
  }
  try {
    const body = JSON.stringify({ tags });
    const timestamp = Math.floor(Date.now() / 1000);
    const res = await fetch(`${siteUrl.replace(/\/+$/, "")}/api/odswiez`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-shine-timestamp": String(timestamp),
        "x-shine-signature": signRevalidation(body, secret, timestamp),
      },
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.warn(`[panel] Strona odpowiedziała na powiadomienie kodem ${res.status}.`);
  } catch (error) {
    console.warn(`[panel] Nie udało się powiadomić strony: ${error instanceof Error ? error.name : "błąd"}.`);
  }
}
