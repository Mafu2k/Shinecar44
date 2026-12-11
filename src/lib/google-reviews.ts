export type GoogleReview = {
  author: string;
  authorUrl: string | null;
  photoUrl: string | null;
  rating: number;
  text: string;
  when: string;
};

export type GoogleReviewsData = {
  placeId: string;
  rating: number;
  count: number;
  mapsUrl: string | null;
  reviews: GoogleReview[];
};

type RawText = { text?: unknown };
type RawReview = {
  rating?: unknown;
  text?: RawText;
  originalText?: RawText;
  authorAttribution?: { displayName?: unknown; uri?: unknown; photoUri?: unknown };
  relativePublishTimeDescription?: unknown;
};
type RawPlace = {
  id?: unknown;
  rating?: unknown;
  userRatingCount?: unknown;
  googleMapsUri?: unknown;
  reviews?: unknown;
};

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() !== "" ? v.trim() : null);

function parseReview(raw: RawReview): GoogleReview | null {
  const text = str(raw.originalText?.text) ?? str(raw.text?.text);
  const author = str(raw.authorAttribution?.displayName);
  if (!text || !author || typeof raw.rating !== "number") return null;
  return {
    author,
    authorUrl: str(raw.authorAttribution?.uri),
    photoUrl: str(raw.authorAttribution?.photoUri),
    rating: raw.rating,
    text,
    when: str(raw.relativePublishTimeDescription) ?? "",
  };
}

export function parsePlaceReviews(input: unknown): GoogleReviewsData | null {
  const place = (input ?? {}) as RawPlace;
  const placeId = str(place.id);
  if (!placeId || typeof place.rating !== "number" || typeof place.userRatingCount !== "number") return null;
  const reviews = (Array.isArray(place.reviews) ? (place.reviews as RawReview[]) : [])
    .map(parseReview)
    .filter((r): r is GoogleReview => r !== null);
  return { placeId, rating: place.rating, count: place.userRatingCount, mapsUrl: str(place.googleMapsUri), reviews };
}

export function formatRating(rating: number): string {
  return rating.toFixed(1).replace(".", ",");
}

export function reviewCountLabel(count: number): string {
  const lastTwo = count % 100;
  const last = count % 10;
  if (count === 1) return "1 opinia";
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return `${count} opinie`;
  return `${count} opinii`;
}

export function writeReviewUrl(placeId: string): string {
  return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
}
