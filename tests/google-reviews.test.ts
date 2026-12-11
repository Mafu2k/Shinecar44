import { describe, expect, it } from "vitest";
import { formatRating, parsePlaceReviews, reviewCountLabel, writeReviewUrl } from "@/lib/google-reviews";

const sample = {
  id: "ChIJ0991FU03EUcRSkxoSmhrTkA",
  rating: 4.96,
  userRatingCount: 37,
  googleMapsUri: "https://maps.google.com/?cid=1",
  reviews: [
    {
      rating: 5,
      text: { text: "Super robota, auto jak nowe.", languageCode: "pl" },
      originalText: { text: "Super robota, auto jak nowe.", languageCode: "pl" },
      authorAttribution: { displayName: "Jan K.", uri: "https://www.google.com/maps/contrib/1", photoUri: "https://lh3.googleusercontent.com/a/x" },
      relativePublishTimeDescription: "2 tygodnie temu",
      publishTime: "2026-11-20T10:00:00Z",
    },
    { rating: 5, authorAttribution: { displayName: "Bez tekstu" }, relativePublishTimeDescription: "miesiąc temu" },
    {
      rating: 4,
      originalText: { text: "Solidnie.", languageCode: "pl" },
      authorAttribution: { displayName: "Ola" },
      relativePublishTimeDescription: "rok temu",
    },
  ],
};

describe("parsePlaceReviews", () => {
  it("maps the Places API response and skips reviews without text", () => {
    const data = parsePlaceReviews(sample);
    expect(data).toEqual({
      placeId: "ChIJ0991FU03EUcRSkxoSmhrTkA",
      rating: 4.96,
      count: 37,
      mapsUrl: "https://maps.google.com/?cid=1",
      reviews: [
        {
          author: "Jan K.",
          authorUrl: "https://www.google.com/maps/contrib/1",
          photoUrl: "https://lh3.googleusercontent.com/a/x",
          rating: 5,
          text: "Super robota, auto jak nowe.",
          when: "2 tygodnie temu",
        },
        { author: "Ola", authorUrl: null, photoUrl: null, rating: 4, text: "Solidnie.", when: "rok temu" },
      ],
    });
  });

  it("returns null for errors and garbage", () => {
    expect(parsePlaceReviews(null)).toBeNull();
    expect(parsePlaceReviews({ error: { code: 403 } })).toBeNull();
    expect(parsePlaceReviews({ id: "x", rating: "5" })).toBeNull();
  });
});

describe("formatting", () => {
  it("formats the rating the Polish way", () => {
    expect(formatRating(4.96)).toBe("5,0");
    expect(formatRating(4.84)).toBe("4,8");
  });

  it("declines the review count", () => {
    expect(reviewCountLabel(1)).toBe("1 opinia");
    expect(reviewCountLabel(3)).toBe("3 opinie");
    expect(reviewCountLabel(12)).toBe("12 opinii");
    expect(reviewCountLabel(22)).toBe("22 opinie");
    expect(reviewCountLabel(37)).toBe("37 opinii");
  });

  it("builds the write-a-review link", () => {
    expect(writeReviewUrl("ChIJabc")).toBe("https://search.google.com/local/writereview?placeid=ChIJabc");
  });
});
