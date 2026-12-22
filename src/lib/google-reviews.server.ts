import { cacheLife } from "next/cache";
import { SITE } from "@/data/site";
import { getCompanyData } from "@/lib/cms/company";
import { parsePlaceReviews, type GoogleReviewsData } from "@/lib/google-reviews";

const PLACES_API = "https://places.googleapis.com/v1";

async function resolvePlaceId(key: string): Promise<string | null> {
  const configured = process.env.GOOGLE_PLACE_ID?.trim();
  if (configured) return configured;
  const { address } = await getCompanyData();
  const res = await fetch(`${PLACES_API}/places:searchText`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.id" },
    body: JSON.stringify({
      textQuery: `${SITE.name} ${address.street} ${address.city}`,
      languageCode: "pl",
      regionCode: "PL",
    }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { places?: { id?: string }[] };
  return body.places?.[0]?.id ?? null;
}

export async function getGoogleReviews(): Promise<GoogleReviewsData | null> {
  "use cache";
  cacheLife("days");
  const key = process.env.GOOGLE_PLACES_API_KEY?.trim();
  if (!key) return null;
  try {
    const placeId = await resolvePlaceId(key);
    if (!placeId) return null;
    const res = await fetch(`${PLACES_API}/places/${encodeURIComponent(placeId)}?languageCode=pl&regionCode=PL`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "id,rating,userRatingCount,googleMapsUri,reviews" },
    });
    if (!res.ok) return null;
    return parsePlaceReviews(await res.json());
  } catch {
    return null;
  }
}
