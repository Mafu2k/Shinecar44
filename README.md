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

Oferty specjalne, realizacje, układ strony głównej, strony „O nas”, „Voucher”, „Sklep”, podstrony usług, dane firmy, zdjęcia i paski ogłoszeń edytuje się w osobnej aplikacji w `cms/` (Payload CMS), wdrażanej jako osobny projekt Vercel. Strona czyta z niej opublikowane treści i działa dalej, gdy panel nie odpowiada (pokazuje wtedy treści zapasowe z `src/content/`, a stronę główną w dzisiejszym układzie). Wdrożenie, konta, kopie zapasowe: [cms/README.md](cms/README.md).

Strona potrzebuje dwóch zmiennych, żeby czytać z panelu: `CMS_URL` (adres panelu) i `CMS_API_KEY` (klucz API konta „strona”). Do odświeżania po zmianach potrzebuje też `REVALIDATE_SECRET`, takiego samego jak w panelu. Na produkcji wymagana jest też `CMS_SNAPSHOT_URL`, adres pliku migawki (patrz niżej). Lokalnie może być pusta.

Podgląd na żywo wymaga dodatkowo `CMS_PREVIEW_API_KEY` (klucz API konta „podglad”) i `PREVIEW_SECRET` (ta sama wartość co w panelu, `openssl rand -base64 32`). Panel potrzebuje do niego `PREVIEW_SECRET` i `SITE_URL`. Jak założyć konto, uzupełnić nowe treści seedem i w jakiej kolejności wdrożyć stronę i panel: [cms/README.md](cms/README.md) (najpierw strona, potem panel; nie wycofuj samej strony do starszej wersji, gdy panel jest już nowy).

Oba programy lokalnie (dwa terminale, wymagany lokalny Postgres opisany w `cms/README.md`):

```bash
# panel: http://localhost:3100/studio-lokalny
cd cms && npm ci && npm run dev

# strona: http://localhost:3000
CMS_URL=http://localhost:3100 CMS_API_KEY=<klucz> REVALIDATE_SECRET=<sekret> CMS_PREVIEW_API_KEY=<klucz podgladu> PREVIEW_SECRET=<sekret podgladu> npm run dev
```

### Migawka treści

Panel po każdej zmianie zapisuje plik `migawka/tresci.json` z ostatnią opublikowaną treścią (oferty, paski, realizacje, wszystkie strony i dane firmy). Strona czyta treść w kolejności: panel, potem migawka spod `CMS_SNAPSHOT_URL`, a dopiero gdy i jej brak, treści zapasowe z `src/content/`. Dzięki temu awaria panelu nie cofa strony do wersji sprzed zmian. Bez `CMS_SNAPSHOT_URL` każda chwilowa awaria albo zbyt wolny start panelu pokazuje na co najmniej pół minuty treści zapasowe i domyślny układ strony głównej, dlatego na produkcji ta zmienna jest wymagana. `npm run build` wypisuje ostrzeżenie, gdy `CMS_URL` i `CMS_API_KEY` są ustawione, a `CMS_SNAPSHOT_URL` nie (budowanie idzie dalej). Skąd wziąć adres pliku: [cms/README.md](cms/README.md).

Lokalna weryfikacja całości: `npm run lint && npm run typecheck && npm test && npm run build && npm run e2e`, a w `cms/`: `npm test && npm run typecheck && npm run build && npm run e2e`.

## Gałęzie

- `develop`: rozwój, podglądy na Vercelu.
- `prod`: wersja produkcyjna.
