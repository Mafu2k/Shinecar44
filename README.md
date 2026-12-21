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

## Panel treści

Oferty specjalne, zdjęcia i paski ogłoszeń edytuje się w osobnej aplikacji w `cms/` (Payload CMS), wdrażanej jako osobny projekt Vercel. Strona czyta z niej opublikowane treści i działa dalej, gdy panel nie odpowiada (pokazuje wtedy treści zapasowe z `src/content/`). Wdrożenie, konta, kopie zapasowe: [cms/README.md](cms/README.md).

Strona potrzebuje dwóch zmiennych, żeby czytać z panelu: `CMS_URL` (adres panelu) i `CMS_API_KEY` (klucz API konta „strona”). Do odświeżania po zmianach potrzebuje też `REVALIDATE_SECRET`, takiego samego jak w panelu.

Oba programy lokalnie (dwa terminale, wymagany lokalny Postgres opisany w `cms/README.md`):

```bash
# panel: http://localhost:3100/studio-lokalny
cd cms && npm ci && npm run dev

# strona: http://localhost:3000
CMS_URL=http://localhost:3100 CMS_API_KEY=<klucz> REVALIDATE_SECRET=<sekret> npm run dev
```

## Gałęzie

- `develop`: rozwój, podglądy na Vercelu.
- `prod`: wersja produkcyjna.
