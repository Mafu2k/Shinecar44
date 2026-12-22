type Shot = { file: string; alt: string; device: "telefon" | "komputer" };

type Section = { id: string; title: string; steps: string[]; note?: string; shots: Shot[] };

export const SHOT_SIZES = {
  telefon: { width: 780, height: 1240 },
  komputer: { width: 1200, height: 750 },
} as const;

export const GUIDE_SECTIONS: Section[] = [
  {
    id: "logowanie",
    title: "Logowanie i kod z aplikacji",
    steps: [
      "Otwórz adres panelu, wpisz swój e-mail i hasło, potem kliknij „Zaloguj”.",
      "Za pierwszym razem panel pokaże kod QR. Zainstaluj w telefonie aplikację do kodów (np. Google Authenticator) i zeskanuj nią kod QR. Jeśli oglądasz panel na tym samym telefonie, kliknij „Dodaj kod ręcznie” i przepisz ciąg znaków do aplikacji.",
      "Wpisz 6 cyfr, które pokazuje aplikacja. Po szóstej cyfrze panel sam przejdzie dalej.",
      "Przy każdym następnym logowaniu po haśle wpisz aktualne 6 cyfr z aplikacji. Cyfry zmieniają się co pół minuty.",
    ],
    note: "Po 5 błędnych próbach konto blokuje się na 15 minut. Jeśli nie pamiętasz hasła albo masz nowy telefon, napisz do właściciela. Po 8 godzinach bez używania panel wylogowuje się sam.",
    shots: [
      {
        file: "logowanie",
        device: "telefon",
        alt: "Ekran logowania na telefonie: logo SHINE CAR 44, pola Email i Hasło oraz czerwony przycisk Zaloguj.",
      },
    ],
  },
  {
    id: "oferta",
    title: "Oferta z terminem od–do",
    steps: [
      "Na pulpicie kliknij „Dodaj ofertę”.",
      "Wpisz „Tytuł” i „Krótki opis”. W polu „Zdjęcie” kliknij „Dodaj” albo „Wybierz z istniejących”.",
      "W części „Cena lub rabat” wybierz, jak pokazać korzyść, np. „Rabat procentowy”, i wpisz liczbę.",
      "W polach „Widoczna od” i „Widoczna do” wybierz dzień i godzinę. Puste „od” oznacza od razu, puste „do” oznacza ofertę stałą.",
      "Jeśli oferta ma być też na stronie głównej, zaznacz „Pokaż na stronie głównej”.",
      "Kliknij „Opublikuj zmiany”. Po dacie z pola „Widoczna do” oferta sama znika ze strony.",
    ],
    shots: [
      {
        file: "oferta-formularz",
        device: "telefon",
        alt: "Formularz oferty na telefonie z wypełnionym tytułem i krótkim opisem oraz przyciskiem Opublikuj zmiany u góry.",
      },
      {
        file: "oferta-terminy",
        device: "telefon",
        alt: "Dolna część formularza oferty: wybrane daty Widoczna od i Widoczna do oraz pole Pokaż na stronie głównej.",
      },
    ],
  },
  {
    id: "pasek",
    title: "Pasek z rabatem i animacją",
    steps: [
      "Na pulpicie kliknij „Dodaj pasek”.",
      "W zakładce „Treść” wpisz krótki tekst, np. „Rabat 10% na pranie tapicerki do niedzieli”. Możesz wybrać ikonę „Procent” i to, dokąd prowadzi kliknięcie.",
      "W zakładce „Wygląd i ruch” wybierz kolor i animację: przewijanie, przenikanie, wjazd z boku, pulsowanie albo bez ruchu.",
      "W zakładce „Kiedy i gdzie” ustaw „Widoczny od” i „Widoczny do”. Jeśli chcesz, zaznacz „Pokaż odliczanie do końca”.",
      "Sprawdź „Podgląd paska” na górze formularza i kliknij „Opublikuj zmiany”.",
    ],
    shots: [
      {
        file: "pasek-tresc",
        device: "telefon",
        alt: "Nowy pasek ogłoszeń: na górze podgląd czerwonego paska z tekstem o rabacie, niżej zakładki Treść, Wygląd i ruch oraz Kiedy i gdzie.",
      },
      {
        file: "pasek-ruch",
        device: "telefon",
        alt: "Zakładka Wygląd i ruch z wyborem koloru paska i rodzaju animacji.",
      },
    ],
  },
  {
    id: "zdjecie",
    title: "Wgranie zdjęcia z telefonu i ustawienie kadru",
    steps: [
      "Otwórz menu (trzy kreski w lewym górnym rogu), wybierz „Zdjęcia”, potem „Dodaj”.",
      "Kliknij „Wybierz plik” i wskaż zdjęcie z galerii albo zrób nowe aparatem. Duże zdjęcie panel sam zmniejszy.",
      "Wpisz „Opis zdjęcia”, czyli co na nim widać. To pole jest wymagane. Kliknij „Zapisz”.",
      "Niżej, w części „Jak zdjęcie wypadnie na stronie”, zobaczysz całe zdjęcie z czerwonym kółkiem, a pod nim cztery kadry.",
      "Jeśli kadr ucina auto, stuknij w zdjęcie w najważniejszym miejscu, np. na przodzie auta. Kółko przeskoczy w to miejsce, a kadry zmienią się od razu. Kliknij „Zapisz”.",
    ],
    note: "Tak samo działa to na telefonie i na komputerze. Na komputerze kółko przesuniesz też strzałkami na klawiaturze albo wpiszesz wartości w polach „Od lewej (%)” i „Od góry (%)”.",
    shots: [
      {
        file: "zdjecie-dodawanie",
        device: "telefon",
        alt: "Dodawanie zdjęcia na telefonie: wybrane zdjęcie, wypełnione pole Opis zdjęcia i przycisk Zapisz.",
      },
      {
        file: "zdjecie-kadr",
        device: "telefon",
        alt: "Zdjęcie auta na telefonie z czerwonym kółkiem punktu ostrości, polami Od lewej i Od góry oraz kadrami pod spodem.",
      },
    ],
  },
  {
    id: "strona-glowna",
    title: "Układanie strony głównej",
    steps: [
      "Na pulpicie kliknij „Ułóż stronę główną”. Zobaczysz listę sekcji w takiej kolejności, jak na stronie.",
      "Kliknij nazwę sekcji, aby ją rozwinąć i zmienić teksty, zdjęcie albo „Tło bloku”.",
      "Kolejność zmienisz, przeciągając sekcję za kropki po lewej albo wybierając z menu z trzema kropkami „Przesuń wyżej” lub „Przesuń niżej”.",
      "Aby schować sekcję bez usuwania, zaznacz w niej „Ukryj na stronie”.",
      "Nową sekcję dodasz przyciskiem „Dodaj sekcję” na dole listy.",
      "Kliknij „Opublikuj zmiany”.",
    ],
    shots: [
      {
        file: "strona-glowna-lista",
        device: "telefon",
        alt: "Lista sekcji strony głównej: nagłówek główny, usługi, oferty specjalne, o nas i kolejne, z przyciskiem Dodaj sekcję.",
      },
      {
        file: "strona-glowna-sekcja",
        device: "telefon",
        alt: "Rozwinięta sekcja z polami Ukryj na stronie, Tło bloku i Tytuł sekcji.",
      },
    ],
  },
  {
    id: "realizacja",
    title: "Dodanie realizacji",
    steps: [
      "Na pulpicie kliknij „Dodaj realizację”.",
      "Wpisz, co zrobiliście, oraz markę i model auta.",
      "Dodaj od 1 do 8 zdjęć. Pierwsze jest główne.",
      "Kliknij „Dodaj usługę” i wpisz po jednej wykonanej pracy w wierszu.",
      "Zaznacz „Pokaż na stronie głównej”, jeśli chcesz, i kliknij „Opublikuj zmiany”.",
    ],
    note: "Kolejność realizacji na stronie zmienisz na liście „Realizacje”, przeciągając wiersze.",
    shots: [
      {
        file: "realizacja",
        device: "telefon",
        alt: "Formularz realizacji z wpisanym rodzajem pracy, marką auta, zdjęciem i przyciskiem Opublikuj zmiany.",
      },
    ],
  },
  {
    id: "podglad",
    title: "Podgląd, szkic i publikacja",
    steps: [
      "Panel sam zapisuje to, co wpisujesz, mniej więcej co sekundę. Taki zapis to szkic i klienci go nie widzą.",
      "Nad formularzem widać „Status”: „Szkic” (jeszcze nigdy nie było na stronie), „Zmieniono” (są nowe poprawki, na stronie jest stara treść) albo „Opublikowano”.",
      "Aby zobaczyć, jak wyjdzie, kliknij ikonę oka („Podgląd”). U góry podglądu rozwiń listę „Responsive” i wybierz „Telefon” albo „Komputer”.",
      "Gdy wszystko się zgadza, kliknij „Opublikuj zmiany”. Dopiero wtedy zmiana trafia na stronę.",
      "„Przywróć do opublikowanego” kasuje poprawki, które nie są jeszcze opublikowane; zostaje to, co jest na stronie.",
      "Aby zdjąć ze strony ofertę, pasek albo realizację, otwórz ją, kliknij menu z trzema kropkami i wybierz „Cofnij publikację”.",
      "Tak samo zapisujesz i publikujesz stronę główną, „O nas”, „Voucher”, „Sklep” i sześć „Podstron usług” (tych nie da się dodać ani usunąć, można je tylko edytować). Tych stron nie da się zdjąć: „Cofnij publikację” przywraca tam pierwotne teksty. Jeśli coś ma zniknąć albo się zmienić, popraw treść i opublikuj.",
      "Na dole formularza „Wygląd w Google” możesz zmienić tytuł i opis w wyszukiwarce. Nie musisz tego wypełniać.",
    ],
    note: "Jeśli podgląd pokazuje, że wygasł, odśwież stronę panelu (klawisz F5 albo przeciągnięcie ekranu w dół na telefonie).",
    shots: [
      {
        file: "podglad-status",
        device: "telefon",
        alt: "Formularz oferty ze statusem Zmieniono, odnośnikiem Przywróć do opublikowanego, ikoną oka i przyciskiem Opublikuj zmiany.",
      },
      {
        file: "podglad-komputer",
        device: "komputer",
        alt: "Podgląd na żywo na komputerze: po lewej formularz, po prawej strona w szerokości telefonu.",
      },
    ],
  },
  {
    id: "wersje",
    title: "Przywracanie poprzedniej wersji",
    steps: [
      "Otwórz to, co chcesz cofnąć, i kliknij zakładkę „Wersje”.",
      "Kliknij datę wersji, która była dobra.",
      "Kliknij strzałkę obok „Przywróć tę wersję” i wybierz „Przywróć jako szkic”. Sprawdź treść i kliknij „Opublikuj zmiany”.",
      "Samo „Przywróć tę wersję” od razu pokazuje starą treść na stronie.",
      "Aby usunąć ofertę, pasek albo realizację, otwórz ją, kliknij menu z trzema kropkami, wybierz „Usuń” i „Potwierdź”. Wpis trafia do kosza, który nazywa się „Śmieci”.",
      "Usunięty wpis albo zdjęcie przywrócisz tak: na liście kliknij „Śmieci”, otwórz wpis i kliknij „Przywróć”. Jeśli ma od razu wrócić na stronę, zaznacz „Przywróć jako opublikowaną wersję”.",
    ],
    note: "Przy usuwaniu nie zaznaczaj „Pomiń kosz i usuń na stałe”. Takiego usunięcia nie da się cofnąć.",
    shots: [
      {
        file: "wersje",
        device: "telefon",
        alt: "Starsza wersja oferty z przyciskiem Przywróć tę wersję i strzałką obok niego.",
      },
      {
        file: "kosz",
        device: "telefon",
        alt: "Okno przywracania usuniętego paska z kosza z polem Przywróć jako opublikowaną wersję i przyciskiem Potwierdź.",
      },
    ],
  },
  {
    id: "dane-firmy",
    title: "Dane firmy (tylko właściciel)",
    steps: [
      "Na pulpicie kliknij „Dane firmy”. Ten kafelek widzi tylko właściciel, pozostali mogą dane tylko przeczytać w menu.",
      "Popraw telefon, e-mail, adres, godziny otwarcia albo adresy profili w mediach społecznościowych.",
      "Kliknij „Zapisz”. Tu nie ma szkicu, więc zmiana od razu trafia na stronę.",
    ],
    note: "Pod ten numer dzwonią przyciski „Zadzwoń” na stronie oraz linki, dla których w panelu wybrano „Telefon do studia”. Sprawdź go dwa razy.",
    shots: [
      {
        file: "dane-firmy",
        device: "telefon",
        alt: "Formularz Dane firmy z polami Telefon, E-mail i Adres studia oraz przyciskiem Zapisz.",
      },
    ],
  },
  {
    id: "pomoc",
    title: "Gdy coś nie działa",
    steps: [
      "Nie widać zmiany na stronie: sprawdź, czy status to „Opublikowano” i czy daty „od” i „do” obejmują dzisiejszy dzień. Potem odczekaj kilka minut i odśwież stronę.",
      "Na pulpicie w części „Teraz na stronie” zobaczysz aktywne oferty i paski, a w „Szkicach do opublikowania” to, co czeka na publikację.",
      "Zdjęcie nie chce się wgrać: wybierz plik JPG, PNG albo WebP.",
      "Na stronie widać nieopublikowane zmiany, a na dole ekranu czerwony napis „Podgląd szkicu.”: po podglądzie ten telefon albo ta przeglądarka dalej pokazuje szkice. Kliknij w tym napisie „Zakończ podgląd” albo zamknij przeglądarkę. Klienci szkiców nie widzą.",
      "Panel się nie otwiera: strona dla klientów działa dalej i pokazuje ostatnią opublikowaną treść. Spróbuj ponownie za kilka minut.",
      "Jeśli problem nie znika, napisz albo zadzwoń do właściciela. Opisz, co klikasz, i prześlij zrzut ekranu.",
    ],
    shots: [
      {
        file: "pulpit",
        device: "telefon",
        alt: "Pulpit panelu na telefonie: pod kafelkami lista Teraz na stronie z aktywnymi ofertami i paskiem oraz ich datami końca.",
      },
    ],
  },
];
