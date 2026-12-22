import Image from "next/image";
import { SITE } from "@/data/site";
import { GOOGLE_RATING, REVIEWS } from "@/content/reviews";
import { formatRating, reviewCountLabel, writeReviewUrl } from "@/lib/google-reviews";
import { getGoogleReviews } from "@/lib/google-reviews.server";
import { IconArrow, IconGoogle, IconStar } from "@/components/icons";

type ReviewView = {
  author: string;
  text: string;
  rating?: number;
  when?: string;
  authorUrl?: string | null;
  photoUrl?: string | null;
};

function Stars({ rating, className = "", light = true }: { rating: number; className?: string; light?: boolean }) {
  const full = Math.round(rating);
  return (
    <span className={`flex gap-0.5 ${className}`} role="img" aria-label={`Ocena ${full} na 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <IconStar key={i} className={i < full ? "text-red" : light ? "text-ink/20" : "text-white/20"} />
      ))}
    </span>
  );
}

function Author({ review, light }: { review: ReviewView; light: boolean }) {
  const name = <span className="font-bold">{review.author}</span>;
  return (
    <div className="mt-5 flex items-center gap-3">
      {review.photoUrl ? (
        <Image
          src={review.photoUrl}
          alt=""
          width={40}
          height={40}
          className="size-10 rounded-full bg-wall-deep"
        />
      ) : null}
      <div className="min-w-0">
        {review.authorUrl ? (
          <a href={review.authorUrl} target="_blank" rel="noopener nofollow" className="hover:underline">
            {name}
          </a>
        ) : (
          name
        )}
        {review.when ? (
          <span className={`block text-sm ${light ? "text-graphite" : "text-fog"}`}>{review.when}</span>
        ) : null}
      </div>
    </div>
  );
}

const BACKGROUND = { sciana: "surface-wall", ciemne: "bg-ink", czarne: "bg-void" } as const;

export async function Reviews({
  headingId = "opinie-tytul",
  sectionId = "opinie",
  background = "sciana",
}: {
  headingId?: string;
  sectionId?: string;
  background?: keyof typeof BACKGROUND;
} = {}) {
  const light = background === "sciana";
  const live = await getGoogleReviews();
  const reviews: ReviewView[] = live?.reviews.length ? live.reviews : [...REVIEWS];
  const score = live ? formatRating(live.rating) : GOOGLE_RATING.score;
  const mapsUrl = live?.mapsUrl ?? SITE.googleMapsUrl;

  return (
    <section id={sectionId} aria-labelledby={headingId} className={`${BACKGROUND[background]} py-20 md:py-28`}>
      <div className="mx-auto max-w-7xl px-5 md:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 id={headingId} className="display max-w-2xl text-4xl md:text-6xl">
            Co mówią klienci
          </h2>
          <a href={mapsUrl} target="_blank" rel="noopener" className="group flex items-center gap-4">
            <span className={`display tabular text-6xl ${light ? "text-red-deep" : "text-red-hot"}`}>{score}</span>
            <span>
              <Stars rating={live?.rating ?? 5} light={light} />
              <span
                className={`mt-1 flex items-center gap-1.5 text-sm group-hover:underline ${light ? "text-graphite group-hover:text-ink" : "text-fog group-hover:text-white"}`}
              >
                <IconGoogle />
                {live ? `${reviewCountLabel(live.count)} w Google` : GOOGLE_RATING.source}
              </span>
            </span>
          </a>
        </div>

        <ul className="mt-12 columns-1 gap-8 md:columns-2 lg:columns-3">
          {reviews.map((r) => (
            <li key={`${r.author}-${r.text.slice(0, 16)}`} className={`mb-8 break-inside-avoid border-t-2 pt-5 ${light ? "border-ink" : "border-white/30"}`}>
              <figure>
                {r.rating ? <Stars rating={r.rating} className="mb-3 text-sm" light={light} /> : null}
                <blockquote>
                  <p className="text-lg leading-relaxed whitespace-pre-line">„{r.text}”</p>
                </blockquote>
                <figcaption>
                  <Author review={r} light={light} />
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a href={mapsUrl} target="_blank" rel="noopener" className={`btn ${light ? "btn-ink" : "btn-ghost"}`}>
            Wszystkie opinie w Google <IconArrow />
          </a>
          {live ? (
            <a href={writeReviewUrl(live.placeId)} target="_blank" rel="noopener" className="inline-flex items-center gap-2 px-3 py-3 font-semibold underline-offset-4 hover:underline">
              Wystaw nam opinię <IconArrow />
            </a>
          ) : null}
        </div>
        {live ? (
          <p className={`mt-6 flex items-center gap-1.5 text-xs ${light ? "text-graphite" : "text-fog"}`}>
            <IconGoogle /> Opinie i ocena pochodzą z wizytówki {SITE.name} w Mapach Google.
          </p>
        ) : null}
      </div>
    </section>
  );
}
