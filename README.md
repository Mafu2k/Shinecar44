# Shinecar44

Strona studia detailingu samochodowego **SHINE CAR 44** z Knurowa: oferta z podstronami usług, kalkulator cen, realizacje, opinie, voucher, sklep i kontakt.

## Technologie

Next.js (App Router), React, TypeScript, Tailwind CSS, Vitest. Hosting: Vercel.

## Uruchomienie

```bash
npm install
npm run dev
```

Kontrola jakości:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Zmienne środowiskowe

Wzór w `.env.example`, lokalne wartości w `.env.local`.

- `AI_GATEWAY_API_KEY`: asystent wyboru usługi (lokalnie; na Vercelu wystarczy OIDC).
- `GOOGLE_PLACES_API_KEY`, opcjonalnie `GOOGLE_PLACE_ID`: opinie z wizytówki Google.

## Gałęzie

- `develop`: rozwój, podglądy na Vercelu.
- `prod`: wersja produkcyjna.
