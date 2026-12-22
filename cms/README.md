# Panel treści SHINE CAR 44

Panel oparty na Payload CMS 3.97.0, osobny projekt Vercel w katalogu `cms/`. Zarządza ofertami specjalnymi, realizacjami, układem strony głównej z bloków, zdjęciami i paskami ogłoszeń. Strona publiczna (korzeń repozytorium) czyta opublikowane treści z jego API, a gdy panel nie odpowiada, pokazuje treści zapasowe z `src/content/`.

Ta instrukcja jest dla właściciela technicznego, nie dla pracownika studia. Zakłada konto na Vercelu i dostęp do repozytorium na GitHubie.

## Plan Vercel i regulamin

Projekty stoją na darmowym planie Hobby. Według regulaminu Vercela plan Hobby jest przeznaczony do użytku niekomercyjnego. Właściciel zna to ograniczenie i je zaakceptował (decyzja z 2026-12-21, sekcja 13 specyfikacji). Jeśli studio ma korzystać z panelu w celach firmowych zgodnie z regulaminem, trzeba przejść na plan Pro. Do tej zmiany nie trzeba nic zmieniać w kodzie.

Skutki planu Hobby, które widać w projekcie:

- zadanie cykliczne (kopia zapasowa) może działać najwyżej raz na dobę;
- żądanie do funkcji ma limit rozmiaru treści 4,5 MB, dlatego panel przyjmuje zdjęcia do 4 MB (tylko JPG, PNG, WebP), a większe zdjęcie (np. z telefonu) przeglądarka sama zmniejsza przed wysłaniem do 2400 px po dłuższym boku;
- dostępność reguł zapory (Firewall) zależy od planu, patrz krok 8.

## Zanim zaczniesz

Potrzebujesz lokalnie: Node.js 22.23.5 lub nowszego, `openssl` oraz telefonu z aplikacją do kodów TOTP (np. Google Authenticator, Aegis, 2FAS).

Nigdy nie wklejaj prawdziwych sekretów do repozytorium, zgłoszeń ani czatu. Wzory zmiennych są w `cms/.env.example`, a pliki `.env*` są ignorowane przez git.

## 1. Projekt Vercel `shinecar44-panel`

1. W Vercelu dodaj nowy projekt z repozytorium `Shinecar44`.
2. Nazwij go `shinecar44-panel`.
3. Jako Root Directory ustaw `cms`. Framework to Next.js. Polecenia budowania nie zmieniaj w ustawieniach: `cms/vercel.json` ustawia je na `npm run vercel-build`, czyli najpierw migracje bazy (`payload migrate`), potem `next build` (patrz „Migracje bazy danych”).
4. Nie uruchamiaj jeszcze pierwszego wdrożenia produkcyjnego, dopóki nie ustawisz zmiennych (kroki 2-4). Panel wymaga tych zmiennych przy starcie, więc wdrożenie bez nich się nie uda.

Adres produkcyjny projektu (domena `*.vercel.app` albo własna subdomena) przyda się w zmiennej `PANEL_URL`.

## 2. Baza Neon i magazyn Blob

W ustawieniach projektu `shinecar44-panel` dodaj z Marketplace:

- bazę Neon (Postgres), plan darmowy;
- magazyn Vercel Blob, dostęp publiczny (zdjęcia z oferty są publiczne, kopie zapasowe są zaszyfrowane).

Integracja Blob ustawia `BLOB_READ_WRITE_TOKEN` w projekcie. Integracja Neon ustawia własne zmienne połączenia (np. `DATABASE_URL`). Panel czyta zmienną `DATABASE_URI`, więc w ustawieniach projektu, w zakładce Environment Variables, dodaj `DATABASE_URI` i wklej do niej adres połączenia z Neon (wartość z integracji). Użyj adresu z pulą połączeń (pooled connection string): jego host ma w nazwie `-pooler`, np. `ep-xxx-pooler.eu-central-1.aws.neon.tech`. Panel działa jako funkcje serverless i każda instancja otwiera własne połączenia; bez puli Neon szybko wyczerpie limit połączeń. Sprawdź też, że adres wymaga SSL (`sslmode=require`).

Tabele w bazie tworzą migracje z `cms/src/migrations`. Uruchamia je każde wdrożenie produkcyjne, przed budowaniem panelu (`npm run vercel-build`), więc baza musi być dostępna już w czasie budowania (zmienna `DATABASE_URI` ustawiona dla środowiska Production). Gdyby migracja się nie udała, wdrożenie kończy się błędem, a działać zostaje poprzednia wersja panelu.

## 3. Sekrety

Wygeneruj cztery niezależne wartości, każdą osobnym poleceniem:

```bash
openssl rand -base64 32   # PAYLOAD_SECRET
openssl rand -base64 32   # REVALIDATE_SECRET
openssl rand -base64 32   # CRON_SECRET
openssl rand -base64 32   # BACKUP_KEY
```

- `PAYLOAD_SECRET` podpisuje sesje logowania i jest kluczem do zapisanych kluczy API. Zmiana wylogowuje wszystkich, a do tego unieważnia klucz API konta `strona`: strona przestaje czytać treści z panelu i bez ostrzeżenia pokazuje treści zapasowe. Po zmianie `PAYLOAD_SECRET` wygeneruj na koncie `strona` nowy klucz API (krok 6), wpisz go jako `CMS_API_KEY` w projekcie strony i wdróż stronę ponownie.
- `REVALIDATE_SECRET` musi być identyczny w projekcie panelu i w projekcie strony.
- `CRON_SECRET` Vercel wysyła w nagłówku `Authorization: Bearer ...` przy codziennym zadaniu kopii.
- `BACKUP_KEY` szyfruje kopie zapasowe (AES-256-GCM, dokładnie 32 bajty w base64). Zapisz go w menedżerze haseł poza Vercelem. Bez niego kopii nie da się odszyfrować, a po jego zmianie stare kopie przestają się otwierać.

## 4. Ścieżka panelu i pozostałe zmienne

Panel nie stoi pod `/admin`. Wylosuj ścieżkę:

```bash
echo "/studio-$(openssl rand -hex 6)"
```

Wynik (np. `/studio-3fa9c01b7d2e`) to `PANEL_PATH`. Strona główna panelu i każda nieznana ścieżka zwracają 404. Ukryta ścieżka tylko utrudnia znalezienie panelu, ochronę zapewniają hasła, TOTP i blokada konta.

W ustawieniach projektu, w zakładce Environment Variables, dodaj dla środowiska Production:

| Zmienna | Wartość |
| --- | --- |
| `DATABASE_URI` | adres połączenia z Neon (krok 2) |
| `PAYLOAD_SECRET` | wygenerowany w kroku 3 |
| `FIRST_OWNER_EMAIL` | Twój adres e-mail (konto właściciela, krok 5) |
| `PANEL_PATH` | ścieżka z tego kroku |
| `PANEL_URL` | pełny adres panelu, np. `https://shinecar44-panel.vercel.app`, bez ukośnika na końcu |
| `SITE_URL` | pełny adres strony publicznej |
| `REVALIDATE_SECRET` | wygenerowany w kroku 3 |
| `CRON_SECRET` | wygenerowany w kroku 3 |
| `BACKUP_KEY` | wygenerowany w kroku 3 |
| `BLOB_READ_WRITE_TOKEN` | ustawia integracja Blob |

Nie ustawiaj `TOTP_DISABLED`. Na produkcji panel w ogóle nie wystartuje, jeśli ta zmienna jest ustawiona.

Po dodaniu zmiennych uruchom wdrożenie. Zmiana `PANEL_URL` lub `PANEL_PATH` wymaga ponownego wdrożenia.

### Wdrożenia podglądowe (Preview) panelu

`cms/vercel.json` ma `ignoreCommand`, który pomija budowanie wszystkiego poza produkcją: gałęzie i pull requesty nie tworzą wdrożeń podglądowych panelu. Powód: budowanie uruchamia migracje, a podgląd ze zmiennymi skopiowanymi z produkcji (w Vercelu łatwo zaznaczyć „wszystkie środowiska”) zmieniłby bazę produkcyjną kodem z niezatwierdzonej gałęzi. Bez podglądów zmiany panelu sprawdza się lokalnie, a na Vercelu dopiero po scaleniu do gałęzi produkcyjnej.

Jeśli podglądy panelu będą potrzebne: utwórz w Neon osobną gałąź bazy dla podglądów, ustaw wszystkie zmienne z tabeli dla środowiska Preview (z `DATABASE_URI` wskazującym tę gałąź i osobnymi sekretami), a dopiero potem usuń `ignoreCommand` z `cms/vercel.json`. Nigdy nie dawaj środowisku Preview adresu bazy produkcyjnej.

## 5. Pierwsze logowanie i TOTP

Pierwsze konto może założyć tylko osoba z adresem e-mail ze zmiennej `FIRST_OWNER_EMAIL` (wielkość liter i spacje nie mają znaczenia). Każdy inny adres dostaje odmowę „Pierwsze konto może założyć tylko właściciel wskazany w konfiguracji.”, a bez tej zmiennej na produkcji formularz odmawia każdemu. Dotyczy to zarówno formularza w panelu, jak i adresu API `/api/uzytkownicy/first-register`, który jest dostępny bez znajomości `PANEL_PATH`. Gdy w bazie jest już jakiekolwiek konto, formularz pierwszego konta jest zamknięty dla wszystkich, a kolejne konta zakłada właściciel.

1. Otwórz `PANEL_URL` + `PANEL_PATH`. Panel pokaże formularz tworzenia pierwszego konta.
2. Podaj e-mail ze zmiennej `FIRST_OWNER_EMAIL` i hasło. Hasło musi mieć co najmniej 12 znaków i przejść sprawdzenie siły (łatwe i popularne hasła są odrzucane). Użyj menedżera haseł.
3. Pierwsze konto w pustej bazie dostaje rolę `wlasciciel`.
4. Po zalogowaniu panel wymusza ustawienie TOTP: zeskanuj kod QR aplikacją i potwierdź kodem. Bez tego nie wejdziesz do panelu. Zapisz kody zapasowe, jeśli panel je pokaże.

Zasady logowania:

- 5 błędnych prób logowania blokuje konto na 15 minut, a kolejne próby z jednego adresu IP są ograniczane osobnym licznikiem;
- przypominanie hasła jest wyłączone, hasła resetuje właściciel w kolekcji Użytkownicy;
- sesja wygasa po 8 godzinach.

## 6. Konto `strona` i klucz API dla strony

Strona publiczna czyta treści kluczem API przypisanym do konta o roli `strona`. To konto może tylko czytać opublikowane treści i nie loguje się do panelu.

1. Zalogowany jako właściciel, w kolekcji Użytkownicy dodaj konto z e-mailem `strona@shinecar44.local` i rolą `strona`. Hasło ustaw długie i losowe (nigdzie nie będzie używane).
2. Na koncie włącz klucz API i zapisz konto. Skopiuj wygenerowany klucz. Klucz API może mieć wyłącznie konto o roli `strona`: logowanie kluczem pomija TOTP, więc panel nie pozwala włączyć klucza na koncie właściciela ani redaktora, usuwa klucz przy zmianie roli z `strona` na inną i nie wpuszcza kluczem nikogo poza kontem strony.
3. W projekcie strony (projekt główny, Root Directory `/`), w ustawieniach projektu, w zakładce Environment Variables, ustaw:
   - `CMS_URL`: adres panelu (`PANEL_URL`, bez ścieżki panelu);
   - `CMS_API_KEY`: skopiowany klucz;
   - `REVALIDATE_SECRET`: ta sama wartość co w panelu.
4. Wdróż stronę ponownie. Strona wysyła klucz w nagłówku `Authorization: uzytkownicy API-Key <klucz>`.

Panel po każdej zmianie treści powiadamia stronę na `SITE_URL/api/odswiez` (podpis HMAC z `REVALIDATE_SECRET`), więc strona odświeża się sama.

Po każdej zmianie panel zapisuje też migawkę: plik `migawka/tresci.json` w magazynie Blob z ostatnią opublikowaną treścią (oferty, paski, realizacje, układ strony głównej; bez szkiców). Gdy panel nie odpowiada akurat wtedy, gdy strona się odświeża, strona pokazuje treść z migawki zamiast treści zapasowych. Na produkcji to jest wymagane: bez migawki każda chwilowa awaria albo zbyt wolny start panelu pokazuje na stronie na co najmniej pół minuty treści zapasowe i domyślny układ strony głównej, a budowanie strony wypisuje ostrzeżenie o braku `CMS_SNAPSHOT_URL`. Żeby to włączyć, po pierwszej zmianie w panelu skopiuj z widoku magazynu Blob publiczny adres pliku `migawka/tresci.json` i ustaw go w projekcie strony jako `CMS_SNAPSHOT_URL`, potem wdróż stronę ponownie. Plik zawiera tylko to, co i tak widać na stronie. Lokalnie, bez Blob, panel zapisuje migawkę do katalogu z `SNAPSHOT_LOCAL_DIR` (gdy ta zmienna jest pusta, migawki nie ma).

Alternatywa dla kroku 1-2: `npm run seed` w `cms/` z ustawionym `SEED_SITE_API_KEY` tworzy konto `strona` z tym kluczem, ale tylko gdy w bazie jest już konto właściciela. Seed uruchamia się wobec bazy ze zmiennej `DATABASE_URI`, więc użyj go na produkcji tylko świadomie.

## 7. Konto redaktora

1. W kolekcji Użytkownicy dodaj konto z rolą `redaktor` (e-mail pracownika, silne hasło co najmniej 12 znaków).
2. Przekaż dane osobie ze studia innym kanałem niż adres panelu, najlepiej osobno hasło i osobno ścieżkę.
3. Przy pierwszym logowaniu redaktor sam ustawi TOTP na swoim telefonie.

Redaktor zmienia treści (oferty, paski, realizacje, układ strony głównej, zdjęcia), ale nie widzi kont, kluczy API ani ustawień technicznych. Zapomniane hasło resetuje właściciel.

W panelu zawsze zostaje co najmniej jeden właściciel: ostatniego właściciela nie da się usunąć ani zmienić mu roli („Nie można usunąć ani zmienić roli ostatniego właściciela.”). Żeby przekazać panel innej osobie, najpierw dodaj jej konto z rolą `wlasciciel`, a dopiero potem zmień lub usuń swoje.

## 8. Zapora i ochrona przed botami

Ograniczenie prób logowania opiera się przede wszystkim na blokadzie konta (5 prób, 15 minut) i limicie w samej aplikacji. Dodatkowo, jeśli plan na to pozwala:

- w ustawieniach projektu panelu, w sekcji Firewall, dodaj regułę ograniczającą liczbę żądań na ścieżce logowania panelu (`PANEL_PATH` + `/login` oraz `/api/uzytkownicy/login`);
- włącz ochronę przed botami (Bot Protection) i, w razie podejrzenia ataku, tryb Attack Challenge Mode.

Dostępność tych funkcji i limity zależą od planu. Jeśli na Hobby jakaś funkcja jest niedostępna, pomiń ją. Brak reguł zapory nie osłabia blokady konta ani TOTP, a po przejściu na plan Pro nie trzeba zmieniać kodu.

## 9. Kopie zapasowe i odtwarzanie

Zadanie cykliczne z `cms/vercel.json` wywołuje codziennie o 03:17 UTC `GET /api/kopia` z nagłówkiem `Authorization: Bearer <CRON_SECRET>`. Kopia zawiera oferty, paski, realizacje, układ strony głównej i dane zdjęć (metadane, nie same pliki obrazów) jako JSON, zaszyfrowany AES-256-GCM kluczem `BACKUP_KEY`. Zapisuje się w magazynie Blob jako `kopie/RRRR-MM-DD-<losowy ciąg>.bin`, a kopie starsze niż 30 dni są usuwane. Kopia nie zawiera kont użytkowników. Same pliki zdjęć zostają w Blob.

Magazyn Blob jest publiczny (tego wymagają zdjęcia na stronie), więc plik kopii też ma publiczny adres. Adres zawiera długi losowy ciąg, którego nie da się zgadnąć, nigdzie nie jest publikowany, a treść pliku jest zaszyfrowana AES-256-GCM: bez `BACKUP_KEY` nikt jej nie odczyta ani niezauważenie nie zmieni. Mimo to nie udostępniaj adresów plików z `kopie/`.

Test ręczny po wdrożeniu (nie wklejaj sekretu do historii powłoki; użyj zmiennej środowiskowej):

```bash
curl -s -H "Authorization: Bearer $CRON_SECRET" "$PANEL_URL/api/kopia"
```

Odpowiedź `{"ok":true,...}` oznacza, że plik trafił do Blob. Bez poprawnego nagłówka odpowiedź to 401.

Odszyfrowanie kopii:

1. Pobierz plik `kopie/...bin` z magazynu Blob (widok magazynu w panelu Vercel, prefiks `kopie/`).
2. W katalogu `cms/` ustaw klucz i uruchom:

   ```bash
   BACKUP_KEY='<klucz z menedżera haseł>' npm run kopia:odszyfruj -- ~/Pobrane/2026-12-21-xxxx.bin ~/kopia.json
   ```

   Klucz można też wpisać do lokalnego pliku `cms/.env` (jest ignorowany przez git). Polecenie nie wypisuje klucza ani treści, tylko komunikat o zapisaniu pliku. Zły klucz lub uszkodzony plik kończą się błędem i nie tworzą pliku wyjściowego. Plik wynikowy zawiera dane w postaci jawnej, więc usuń go po użyciu.

Jak realnie odtworzyć dane. W repozytorium nie ma narzędzia do automatycznego importu kopii. Plik JSON jest eksportem danych (oferty, paski, realizacje, układ strony głównej, metadane zdjęć), z którego treści można odczytać i wprowadzić ponownie ręcznie albo jednorazowym skryptem na Local API Payload (wymaga napisania, bo identyfikatory i relacje trzeba odwzorować). Dlatego pierwszą linią obrony jest funkcja przywracania bazy do wybranego momentu w Neon (point-in-time restore); zakres historii zależy od planu Neon, sprawdź go w ustawieniach projektu Neon. Zaszyfrowana kopia z Blob jest drugą linią obrony, na wypadek gdy historia Neon jest za krótka albo baza przepadła.

## Migracje bazy danych

Na produkcji Payload nie zmienia tabel sam. Lokalnie (`npm run dev`) i w testach dopasowuje bazę do kodu automatycznie, ale baza na Neon zmienia się wyłącznie przez migracje z `cms/src/migrations`, uruchamiane przy każdym wdrożeniu produkcyjnym. Dlatego każda zmiana schematu wymaga migracji:

1. Zmień pola kolekcji w `cms/src/collections/` (albo listę podstron `STATIC_ROUTES` w `src/data/site.ts`, z której panel buduje listę stron paska).
2. W katalogu `cms/` utwórz migrację: `npm run migrate:create -- krotki_opis_zmiany`. Polecenie porównuje kod z ostatnią migracją (bez łączenia z bazą) i zapisuje w `cms/src/migrations` plik `.ts` z poleceniami SQL, plik `.json` ze schematem oraz nowy `index.ts`.
3. Przejrzyj wygenerowany SQL. Usunięcie pola albo wartości z listy (np. podstrony) usuwa dane. Jeśli jakiś pasek używa usuwanej podstrony, najpierw zmień go w panelu.
4. Sprawdź lokalnie na osobnej, pustej bazie: `DATABASE_URI=postgres://.../pusta_baza npm run migrate`, a potem `npm test`.
5. Dodaj wszystkie trzy pliki do repozytorium razem ze zmianą kodu.

Testy pilnują, żeby o tym nie zapomnieć: `cms/tests/migrations.test.ts` buduje bazę testową wyłącznie z migracji i kończy się błędem z listą brakujących poleceń SQL, gdy kod różni się od migracji. Test strony `tests/cms-bars.test.ts` robi to samo dla listy podstron, więc zmiana `STATIC_ROUTES` bez migracji panelu nie przejdzie testów strony.

Stan migracji w bazie: `npm run migrate:status`. Nie uruchamiaj `npm run dev` z adresem bazy produkcyjnej: tryb deweloperski zmienia tabele bez migracji i potem `payload migrate` pyta o zgodę na utratę danych.

## Realizacje, strona główna i migawka (część 2)

Zmienne, które doszły w części 2 (wzory w `.env.example` i `cms/.env.example`). `SNAPSHOT_LOCAL_DIR` jest opcjonalna, `CMS_SNAPSHOT_URL` na produkcji wymagana:

| Zmienna | Gdzie | Do czego |
| --- | --- | --- |
| `SNAPSHOT_LOCAL_DIR` | panel, tylko lokalnie | katalog, w którym panel zapisuje `tresci.json` (migawkę), gdy nie ma `BLOB_READ_WRITE_TOKEN`; pusty = brak migawki |
| `CMS_SNAPSHOT_URL` | projekt strony, na produkcji wymagany | publiczny adres pliku `migawka/tresci.json` w Vercel Blob |

Skąd wziąć `CMS_SNAPSHOT_URL`: panel zapisuje plik po każdej zmianie treści, więc najpierw zmień i opublikuj cokolwiek w panelu. W Vercelu otwórz magazyn Blob projektu panelu, znajdź plik `migawka/tresci.json` i skopiuj jego publiczny adres (zaczyna się od `https://` i kończy na `/migawka/tresci.json`). Wpisz go w projekcie strony jako `CMS_SNAPSHOT_URL` i wdróż stronę ponownie. Adres się nie zmienia, bo plik jest nadpisywany pod tą samą nazwą.

Co panel dostał w części 2:

- kolekcja `realizacje` (tytuł, auto, 1-8 zdjęć, usługi, znacznik „na głównej”);
- global `strona-glowna` z polem `bloki`: redaktor przeciąga, ukrywa, usuwa i dodaje bloki. Bloki: nagłówek główny, usługi, oferty, realizacje, opinie, o nas, voucher, sklep, zachęta oraz nowe: kafelki (mozaika), zdjęcie z tekstem i baner. Tło bloku to jeden z trzech gotowych wariantów: ciemne, ściana, czarne;
- podgląd kadrów w bibliotece zdjęć: przy zdjęciu widać, jak wypadnie w każdym kadrze na stronie, a punkt ostrości przesuwa się na podglądzie;
- zmniejszanie zdjęć w przeglądarce: zdjęcie z telefonu (np. 12 MP, ok. 8 MB) jest przed wysłaniem zmniejszane do 2400 px po dłuższym boku i poniżej 4 MB, z zachowaniem obrotu;
- migawka ostatniej opublikowanej treści (oferty, paski, realizacje, strona główna; bez szkiców), zapisywana po każdej zmianie.

Strona zawsze ma układ i treść: gdy redaktor ukryje wszystkie bloki, pokazuje się układ domyślny, a gdy ukryje nagłówek główny, strona ma ukryty wizualnie `h1` „Auto detailing w Knurowie”. Zdjęcie z kosza w kafelku, banerze albo realizacji powoduje pominięcie tego elementu, nie błąd.

### Seed realizacji i strony głównej

`npm run seed` w `cms/` (baza z `DATABASE_URI`, najpierw `npm run migrate`) jest idempotentny: wgrywa zdjęcia z `public/zdjecia` do biblioteki, tworzy realizacje z galerii (opublikowane, po tytule bez duplikatów), układ strony głównej odpowiadający dzisiejszej stronie oraz ofertę z voucherem. Z `SEED_SITE_API_KEY` zakłada też konto `strona`. Z ustawionym `SNAPSHOT_LOCAL_DIR` zapisuje na koniec migawkę.

### Migracje części 2

W `cms/src/migrations` doszły (po `initial`):

- `realizacje`: kolekcja realizacji i jej tabele;
- `strona_glowna`: global strony głównej i podstawowe bloki;
- `bloki_nowe`: kafelki, zdjęcie z tekstem, baner i wspólne pola linku i tła.

Wdrożenie produkcyjne uruchamia je samo (`npm run vercel-build`). Lokalnie na świeżej bazie: `DATABASE_URI=postgres://.../pusta_baza npm run migrate`.

### Testy w przeglądarce panelu

`cd cms && npm run e2e` (lokalny Postgres włączony, `cms/.env` wypełniony). Testy same uruchamiają panel na porcie 3100 z `TOTP_DISABLED=1`, zakładają tymczasowe konto redaktora i sprzątają po sobie. Sprawdzają wgrywanie zdjęć z telefonu (profil iPhone).

## Praca lokalna

```bash
pg_ctlcluster 16 main start         # lokalny Postgres (rola shinecar, bazy shinecar_dev i shinecar_test)
cd cms
cp .env.example .env                # uzupełnij sekrety (openssl rand -base64 32)
npm ci
npm run dev                         # panel na http://localhost:3100/studio-lokalny
npm run seed                        # oferta z voucherem, realizacje z galerii i dzisiejszy układ strony głównej; z SEED_SITE_API_KEY także konto strony
npm test                            # testy na bazie shinecar_test
npm run e2e                         # testy w przeglądarce (profil iPhone): same uruchamiają panel na 3100 bez TOTP, zakładają i usuwają konto testowe
```

Lokalnie, poza produkcją, `TOTP_DISABLED=1` wyłącza kody TOTP (do testów i podglądu). Bez `BLOB_READ_WRITE_TOKEN` zdjęcia zapisują się w `cms/media`, a kopie w `cms/kopie` (albo w `BACKUP_LOCAL_DIR`).
