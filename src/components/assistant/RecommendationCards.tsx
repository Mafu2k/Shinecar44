"use client";

import Link from "next/link";
import { useEffect } from "react";
import { track } from "@/lib/analytics";
import type { RecommendationCard } from "@/lib/assistant/recommend";
import { IconArrow } from "@/components/icons";

export function RecommendationCards({ cards }: { cards: RecommendationCard[] }) {
  useEffect(() => {
    track("assistant_recommendation", { count: cards.length });
  }, [cards.length]);

  return (
    <ul className="space-y-2">
      {cards.map((card) => (
        <li key={card.id} className="border border-white/15 bg-ink px-4 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <Link href={card.pageHref} className="font-semibold hover:text-red-hot hover:underline">
              {card.name}
            </Link>
            <span className="tabular shrink-0 text-sm font-semibold">{card.price}</span>
          </div>
          <Link
            href={card.calculatorHref}
            className="mt-2 inline-flex items-center gap-1.5 text-sm text-fog hover:text-white"
          >
            Przelicz w kalkulatorze <IconArrow />
          </Link>
        </li>
      ))}
    </ul>
  );
}
