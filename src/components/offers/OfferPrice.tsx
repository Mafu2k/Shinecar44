import { offerPriceLabel } from "@/lib/cms/format";
import type { OfferPrice as Price } from "@/lib/cms/schemas";

export function OfferPrice({
  price,
  tone = "dark",
  className = "",
}: {
  price: Price;
  tone?: "dark" | "light";
  className?: string;
}) {
  const label = offerPriceLabel(price);
  if (!label) return null;
  return (
    <p className={`flex flex-wrap items-baseline gap-x-3 ${className}`}>
      <span className="display tabular text-[1.15em]">
        <span className="sr-only">{label.before ? "Cena w ofercie: " : "Rabat: "}</span>
        {label.main}
      </span>
      {label.before ? (
        <s className={`tabular text-[0.6em] font-semibold ${tone === "dark" ? "text-fog" : "text-graphite"}`}>
          <span className="sr-only">zamiast </span>
          {label.before}
        </s>
      ) : null}
    </p>
  );
}
