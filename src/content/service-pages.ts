import { SERVICES, SERVICE_IDS, type Service, type ServicePageSlug } from "../data/services";

export interface ServicePage {
  slug: ServicePageSlug;
  navLabel: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  keyword: string;
  lead: string;
  body: string[];
  forWhom: string[];
  steps: { title: string; text: string }[];
  faq: { q: string; a: string }[];
  related: ServicePageSlug[];
  shopBlurb: string;
  image: { src: string; alt: string; position?: string };
  beforeAfterSlot?: true;
}

export const SERVICE_PAGES: readonly ServicePage[] = [
  {
    slug: "czyszczenie-wnetrza",
    navLabel: "Wnętrze",
    h1: "Czyszczenie wnętrza i pranie tapicerki w Knurowie",
    metaTitle: "Pranie tapicerki i czyszczenie wnętrza auta Knurów",
    metaDescription:
      "Pranie tapicerki, czyszczenie skór i dogłębne sprzątanie wnętrza auta w Knurowie. Usuwamy plamy, zapachy i alergeny. Sprawdź ceny dla swojego auta.",
    keyword: "pranie tapicerki samochodowej Knurów",
    lead: "Odświeżamy kabinę od podłogi po podsufitkę: odkurzanie, pranie ekstrakcyjne foteli i dywanów, czyszczenie skór i plastików. Wnętrze wraca do stanu, w którym znów chce się wsiadać.",
    body: [
      "Zaczynamy od rozmowy o tym, co przeszkadza najbardziej: plamy na fotelach, zapach po zwierzęciu, piasek w dywanikach czy zmatowiałe plastiki. Do tego dobieramy zakres. Szybkie odświeżenie wystarczy autu zadbanemu na co dzień, a auto z rodziną i psem na pokładzie zwykle potrzebuje pełnego prania.",
      "Tapicerkę materiałową pierzemy metodą ekstrakcyjną: środek wnika w tkaninę, a maszyna wypłukuje i odsysa brud razem z wodą. Skórę czyścimy delikatniejszymi preparatami i zabezpieczamy, żeby nie pękała i nie traciła koloru.",
    ],
    forWhom: [
      "Plamy na fotelach, kanapie lub podsufitce",
      "Nieprzyjemny zapach w kabinie, np. po zwierzęciu lub dymie",
      "Auto przed sprzedażą albo tuż po zakupie z drugiej ręki",
      "Skórzana tapicerka, która straciła kolor i miękkość",
    ],
    steps: [
      { title: "Oględziny", text: "Sprawdzamy rodzaj tapicerki, zabrudzenia i miejsca wymagające szczególnej uwagi." },
      { title: "Odkurzanie i detale", text: "Usuwamy suchy brud ze szczelin, kanałów wentylacji, prowadnic foteli i bagażnika." },
      { title: "Pranie lub czyszczenie skór", text: "Pierzemy tkaniny ekstrakcyjnie, a skórę czyścimy i zabezpieczamy." },
      { title: "Plastiki i szyby", text: "Czyścimy kokpit, boczki i szyby od środka, bez tłustego połysku." },
      { title: "Odbiór", text: "Oglądamy razem efekt i podpowiadamy, jak utrzymać wnętrze w czystości." },
    ],
    faq: [
      {
        q: "Ile schnie tapicerka po praniu?",
        a: "To zależy od materiału i pogody. Po praniu ekstrakcyjnym fotele są wilgotne i potrzebują kilku godzin, żeby wyschnąć. Dokładny czas podamy przy umawianiu wizyty.",
      },
      {
        q: "Czy pranie usunie każdą plamę?",
        a: "Większość plam z jedzenia, napojów czy błota schodzi całkowicie. Stare plamy z tuszu, farby lub przebarwienia materiału mogą zostać jaśniejsze, ale nie zawsze znikną w stu procentach. Powiemy to uczciwie przy oględzinach.",
      },
      {
        q: "Dlaczego pranie tapicerki wymaga czyszczenia Premium?",
        a: "Pranie robimy na czystym wnętrzu: najpierw usuwamy suchy brud ze wszystkich zakamarków, potem pierzemy. Inaczej brud z dywaników i szczelin wróciłby na wyprane fotele.",
      },
      {
        q: "Czy usuwacie zapach dymu papierosowego?",
        a: "Pranie tapicerki i dokładne czyszczenie wnętrza wyraźnie ograniczają zapachy. Przy mocno zakorzenionym zapachu dymu ocenimy na miejscu, jaki efekt da się osiągnąć.",
      },
    ],
    related: ["pakiety", "mycie-detailingowe"],
    shopBlurb: "Chcesz utrzymać efekt dłużej? W naszym sklepie znajdziesz chemię do wnętrza, której używamy na co dzień.",
    image: { src: "/zdjecia/mercedes_strona_www_2026.jpg", alt: "Mercedes C-Klasa po korekcie lakieru i praniu skórzanej tapicerki w SHINE CAR 44" },
  },
  {
    slug: "mycie-detailingowe",
    navLabel: "Mycie",
    h1: "Mycie detailingowe i dekontaminacja lakieru w Knurowie",
    metaTitle: "Mycie detailingowe i dekontaminacja lakieru Knurów",
    metaDescription:
      "Ręczne mycie detailingowe, dekontaminacja lakieru i czyszczenie felg w Knurowie. Bezpieczne dla lakieru, bez rys z myjni automatycznej. Sprawdź ceny.",
    keyword: "mycie detailingowe Knurów",
    lead: "Myjemy ręcznie, metodą bezpieczną dla lakieru. Od szybkiego mycia nadwozia po pełną dekontaminację, która usuwa smołę, opad metaliczny i zanieczyszczenia wżarte w lakier.",
    body: [
      "Myjnia automatyczna i źle dobrana gąbka to najczęstsze źródło drobnych rys, które widać w słońcu jako pajęczynę na lakierze. My zaczynamy od piany aktywnej i mycia wstępnego, a dopiero potem dotykamy lakieru rękawicą. Felgi i opony czyścimy osobnymi narzędziami.",
      "Dekontaminacja to krok dalej. Glinka i dedykowane środki zdejmują to, czego zwykłe mycie nie ruszy: smołę, żywicę, owady i drobinki metalu z klocków hamulcowych. Gładki lakier jest bazą pod polerowanie, wosk i powłokę ceramiczną.",
    ],
    forWhom: [
      "Regularne, bezpieczne mycie zadbanego auta",
      "Lakier szorstki w dotyku mimo umycia",
      "Felgi zapieczone pyłem z klocków hamulcowych",
      "Przygotowanie auta do polerowania lub powłoki",
    ],
    steps: [
      { title: "Mycie wstępne", text: "Piana aktywna i spłukanie usuwają większość brudu bez dotykania lakieru." },
      { title: "Felgi i opony", text: "Czyścimy koła osobnymi szczotkami, także od wewnętrznej strony felgi." },
      { title: "Mycie właściwe", text: "Ręczne mycie rękawicą metodą dwóch wiader, bez przenoszenia piasku po lakierze." },
      { title: "Dekontaminacja", text: "W pakiecie: usuwanie smoły, opadu metalicznego i glinkowanie lakieru." },
      { title: "Osuszanie", text: "Miękkie ręczniki i dmuchawa, żeby nie zostały zacieki ani mikrorysy." },
    ],
    faq: [
      {
        q: "Czym mycie detailingowe różni się od myjni?",
        a: "Myjemy ręcznie i etapami: najpierw zdejmujemy brud bezdotykowo, potem myjemy rękawicą, a osuszamy miękkimi ręcznikami. Dzięki temu nie powstają rysy, które zostawiają szczotki i brudne gąbki.",
      },
      {
        q: "Jak często robić dekontaminację lakieru?",
        a: "Zwykle wystarcza raz lub dwa razy w roku, a zawsze przed polerowaniem i nałożeniem powłoki. Jeśli lakier po umyciu jest szorstki w dotyku, to znak, że czas na dekontaminację.",
      },
      {
        q: "Czy myjecie auta z powłoką ceramiczną?",
        a: "Tak. Do aut z powłoką dobieramy łagodne środki, które jej nie osłabiają, i podpowiemy, jak myć auto samodzielnie.",
      },
    ],
    related: ["korekta-lakieru", "powloki-ceramiczne"],
    shopBlurb: "Myjesz auto sam? W sklepie są szampony, środki do felg i zestawy do dekontaminacji, których używamy w studiu.",
    image: { src: "/zdjecia/mx5_strona_www_2026.jpg", alt: "Mazda MX-5 po myciu detailingowym i zabezpieczeniu woskiem" },
  },
  {
    slug: "korekta-lakieru",
    navLabel: "Polerowanie",
    h1: "Korekta lakieru i polerowanie auta w Knurowie",
    metaTitle: "Korekta lakieru i polerowanie auta Knurów",
    metaDescription:
      "Polerowanie i korekta lakieru w Knurowie: usuwamy rysy, hologramy i matowienia. Korekta 1-step, 2-step lub pełna, z renowacją reflektorów. Sprawdź ceny.",
    keyword: "korekta lakieru Knurów",
    lead: "Usuwamy rysy, hologramy i matowienia, które zbierają się na lakierze po latach mycia i jazdy. Zakres korekty dobieramy do stanu lakieru, żeby uzyskać głęboki połysk bez zbędnego ścierania.",
    body: [
      "Korekta lakieru to maszynowe polerowanie, które wyrównuje powierzchnię lakieru bezbarwnego. Rysy przestają łamać światło, więc lakier znów wygląda głęboko i odbija otoczenie jak lustro.",
      "Wersja 1-step to jeden etap pastą o średniej ścieralności: dobra poprawa połysku i redukcja drobnych rys. Wersja 2-step najpierw usuwa głębsze defekty, a potem wykańcza lakier na wysoki połysk. Pełna korekta to praca wieloetapowa dla wymagających, z renowacją reflektorów w pakiecie.",
    ],
    forWhom: [
      "Pajęczyna rys widoczna w słońcu",
      "Matowy, zmęczony lakier",
      "Hologramy po wcześniejszym, źle wykonanym polerowaniu",
      "Przygotowanie auta do sprzedaży lub powłoki ceramicznej",
    ],
    steps: [
      { title: "Mycie i dekontaminacja", text: "Polerujemy wyłącznie gładki, czysty lakier, dlatego dekontaminacja jest zawsze pierwszym krokiem." },
      { title: "Ocena lakieru", text: "Oglądamy lakier w świetle inspekcyjnym i dobieramy pady oraz pasty na próbnym polu." },
      { title: "Korekta", text: "Polerujemy element po elemencie, kontrolując efekt w mocnym świetle." },
      { title: "Odtłuszczenie i kontrola", text: "Zdejmujemy resztki past, żeby zobaczyć prawdziwy efekt, a nie wypełnione rysy." },
      { title: "Zabezpieczenie", text: "Polecamy zamknąć efekt woskiem albo powłoką ceramiczną." },
    ],
    faq: [
      {
        q: "Czym różni się polerowanie 1-step od 2-step?",
        a: "1-step to jeden etap polerowania: wyraźnie poprawia połysk i usuwa drobne rysy. 2-step ma osobny etap cięcia głębszych defektów i etap wykończenia, więc efekt lustra jest mocniejszy.",
      },
      {
        q: "Czy polerowanie usunie każdą rysę?",
        a: "Usuwa rysy w lakierze bezbarwnym. Rysa, którą wyczuwasz paznokciem, często sięga głębiej i można ją tylko zmniejszyć. Zawsze zostawiamy bezpieczny zapas lakieru.",
      },
      {
        q: "Dlaczego korekta wymaga dekontaminacji?",
        a: "Drobinki smoły i metalu na lakierze działałyby pod padem jak papier ścierny i robiły nowe rysy. Dlatego przed każdym polerowaniem lakier musi być idealnie gładki.",
      },
      {
        q: "Jak długo utrzyma się efekt?",
        a: "Usunięte rysy nie wracają, ale nowe powstają przy złym myciu. Zabezpieczenie woskiem lub powłoką i bezpieczne mycie pozwalają utrzymać efekt latami.",
      },
    ],
    related: ["powloki-ceramiczne", "mycie-detailingowe"],
    shopBlurb: "Po korekcie liczy się bezpieczne mycie. W sklepie znajdziesz szampony i quick detailery, które nie porysują lakieru.",
    image: { src: "/zdjecia/miata_strona_www_2026.jpg", alt: "Srebrna Mazda MX-5 po korekcie lakieru one step w SHINE CAR 44" },
    beforeAfterSlot: true,
  },
  {
    slug: "powloki-ceramiczne",
    navLabel: "Ochrona",
    h1: "Powłoki ceramiczne i woskowanie auta w Knurowie",
    metaTitle: "Powłoka ceramiczna i wosk na lakier Knurów",
    metaDescription:
      "Powłoki ceramiczne 1,5, 3 i 5-letnie oraz woskowanie auta w Knurowie. Hydrofobowy efekt, łatwiejsze mycie i ochrona lakieru przed UV. Sprawdź ceny.",
    keyword: "powłoka ceramiczna Knurów",
    lead: "Zabezpieczamy lakier woskiem albo powłoką ceramiczną. Woda spływa sama, brud trzyma się słabiej, a lakier jest chroniony przed słońcem i chemią drogową nawet do pięciu lat.",
    body: [
      "Wosk to klasyka: daje ciepły połysk i ochronę na kilka miesięcy. Powłoka ceramiczna tworzy twardszą, trwalszą warstwę, która wiąże się z lakierem. Wybieramy wariant 1,5, 3 lub 5-letni w zależności od tego, jak długo chcesz mieć spokój.",
      "Powłoka podkreśla wszystko, co jest pod nią, także rysy. Dlatego przed jej nałożeniem lakier przechodzi dekontaminację i pełną korektę. Dopiero na idealnie przygotowanej powierzchni ceramika daje efekt, za który płacisz.",
    ],
    forWhom: [
      "Nowe auto, które chcesz zabezpieczyć od pierwszego dnia",
      "Lakier po korekcie, którego efekt chcesz utrwalić",
      "Łatwiejsze mycie i mniej przyklejonego brudu",
      "Ochrona przed UV, solą drogową i ptasimi odchodami",
    ],
    steps: [
      { title: "Dekontaminacja", text: "Usuwamy z lakieru wszystkie zanieczyszczenia, także te niewidoczne gołym okiem." },
      { title: "Korekta lakieru", text: "Powłoka utrwala stan lakieru, więc najpierw usuwamy rysy i hologramy." },
      { title: "Odtłuszczenie", text: "Lakier musi być wolny od olejów z past, żeby powłoka dobrze się związała." },
      { title: "Aplikacja", text: "Nakładamy wosk lub powłokę panel po panelu i kontrolujemy równomierność w świetle." },
      { title: "Utwardzanie i odbiór", text: "Powłoka potrzebuje czasu na związanie. Przekażemy zasady mycia w pierwszych tygodniach." },
    ],
    faq: [
      {
        q: "Wosk czy powłoka ceramiczna?",
        a: "Wosk jest tańszy i daje ochronę na kilka miesięcy. Powłoka kosztuje więcej, ale chroni od 1,5 do 5 lat i znacznie ułatwia mycie. Jeśli planujesz jeździć autem dłużej, powłoka zwykle wychodzi korzystniej.",
      },
      {
        q: "Dlaczego powłoka wymaga pełnej korekty lakieru?",
        a: "Ceramika zamyka lakier w stanie, w jakim jest. Rysy pod powłoką byłyby widoczne przez lata, dlatego najpierw wyrównujemy lakier, a dopiero potem go zabezpieczamy.",
      },
      {
        q: "Jak myć auto z powłoką ceramiczną?",
        a: "Ręcznie, łagodnym szamponem i czystą rękawicą, bez szczotek z myjni automatycznej. Przy odbiorze podpowiemy, jakich środków używać.",
      },
      {
        q: "Czy powłokę można nałożyć na nowe auto?",
        a: "Tak, to najlepszy moment. Nawet nowy lakier ma często drobne defekty z transportu, więc i tak go dokładnie sprawdzamy przed aplikacją.",
      },
    ],
    related: ["korekta-lakieru", "folie-ppf"],
    shopBlurb: "Do pielęgnacji auta z woskiem lub powłoką polecamy chemię z naszego sklepu, bezpieczną dla zabezpieczeń.",
    image: { src: "/zdjecia/lexus_strona_www_2026.jpg", alt: "Lexus IS z indywidualną okleiną i zabezpieczeniem lakieru w SHINE CAR 44" },
  },
  {
    slug: "folie-ppf",
    navLabel: "Folie",
    h1: "Folia PPF, zmiana koloru i dechroming w Knurowie",
    metaTitle: "Folia PPF, zmiana koloru auta i dechroming Knurów",
    metaDescription:
      "Folia ochronna PPF na lakier i lampy, zmiana koloru auta folią winylową oraz dechroming w Knurowie. Wycena indywidualna po oględzinach auta.",
    keyword: "folia PPF Knurów",
    lead: "Bezbarwna folia PPF chroni lakier przed odpryskami od kamieni i rysami. Folią winylową zmienimy kolor auta albo przyciemnimy chromy, bez ingerencji w oryginalny lakier.",
    body: [
      "PPF to gruba, elastyczna folia, która przyjmuje uderzenia zamiast lakieru. Najczęściej oklejamy maskę, zderzak, lusterka i reflektory, czyli miejsca, które najbardziej cierpią na trasie. Drobne zarysowania folii wygładzają się pod wpływem ciepła.",
      "Folia winylowa pozwala odmienić auto: zmienić kolor całego nadwozia, okleić dach albo zamienić chromowane listwy na czarne. Lakier pod folią pozostaje chroniony, a zmianę da się w przyszłości odwrócić.",
    ],
    forWhom: [
      "Dużo jazdy autostradą i odpryski na masce",
      "Nowe auto, którego przód chcesz uchronić",
      "Chęć zmiany koloru bez lakierowania",
      "Dechroming listew, logo i grilla",
    ],
    steps: [
      { title: "Konsultacja", text: "Ustalamy zakres oklejenia, rodzaj folii i efekt, na którym ci zależy." },
      { title: "Przygotowanie lakieru", text: "Myjemy i dekontaminujemy auto, a w razie potrzeby poprawiamy lakier przed oklejeniem." },
      { title: "Aplikacja", text: "Oklejamy element po elemencie, dbając o krawędzie i miejsca trudno dostępne." },
      { title: "Kontrola i odbiór", text: "Sprawdzamy krawędzie i przekazujemy zalecenia na pierwsze dni po oklejeniu." },
    ],
    faq: [
      {
        q: "Ile kosztuje oklejenie folią PPF?",
        a: "Cena zależy od auta i zakresu: inaczej wycenia się same reflektory, a inaczej cały przód. Dlatego przygotowujemy wycenę indywidualnie po obejrzeniu auta.",
      },
      {
        q: "Czy folię można później zdjąć?",
        a: "Tak. Dobrej jakości folia schodzi bez uszkodzenia oryginalnego lakieru, jeśli lakier był fabryczny lub prawidłowo naprawiony.",
      },
      {
        q: "Czym różni się PPF od folii winylowej?",
        a: "PPF jest gruba i przezroczysta, służy do ochrony lakieru. Folia winylowa jest cieńsza i kolorowa, służy do zmiany wyglądu auta.",
      },
    ],
    related: ["powloki-ceramiczne", "korekta-lakieru"],
    shopBlurb: "Do pielęgnacji folii i lakieru znajdziesz w naszym sklepie łagodne szampony i quick detailery.",
    image: { src: "/zdjecia/lexus_strona_www_2026.jpg", alt: "Lexus IS z indywidualną okleiną wykonaną w SHINE CAR 44" },
  },
  {
    slug: "pakiety",
    navLabel: "Pakiety",
    h1: "Pakiety detailingowe w Knurowie",
    metaTitle: "Pakiety detailingowe: wnętrze i nadwozie Knurów",
    metaDescription:
      "Pakiety detailingowe w Knurowie: odświeżenie wnętrza i mycie nadwozia w jednym terminie albo własny zestaw usług z wyceną w kalkulatorze online.",
    keyword: "detailing samochodowy Knurów",
    lead: "Komplet to odświeżenie wnętrza i mycie podstawowe nadwozia w jednym terminie. Możesz też złożyć własny pakiet z dowolnych usług i od razu zobaczyć orientacyjną cenę w kalkulatorze.",
    body: [
      "Najczęściej klienci łączą czyszczenie wnętrza z myciem nadwozia albo korektę lakieru z powłoką ceramiczną. W kalkulatorze zaznaczasz, co cię interesuje, wybierasz rozmiar auta i widzisz widełki cenowe.",
      "Wycenę z kalkulatora możesz jednym kliknięciem dołączyć do wiadomości. Oddzwonimy, potwierdzimy zakres po oględzinach i umówimy termin.",
    ],
    forWhom: [
      "Kompleksowe odświeżenie auta w jednym terminie",
      "Przygotowanie auta do sprzedaży",
      "Prezent dla kogoś, kto dba o auto",
      "Sezonowe porządki po zimie",
    ],
    steps: [
      { title: "Wybór usług", text: "Zaznacz usługi w kalkulatorze albo opisz, czego potrzebujesz." },
      { title: "Wycena", text: "Kalkulator pokaże orientacyjną cenę dla rozmiaru twojego auta." },
      { title: "Kontakt", text: "Wyślij wycenę w formularzu albo zadzwoń. Potwierdzimy zakres i termin." },
      { title: "Realizacja", text: "Wykonujemy usługi w jednym terminie i oddajemy gotowe auto." },
    ],
    faq: [
      {
        q: "Co zawiera pakiet Komplet?",
        a: "Odświeżenie wnętrza (odkurzanie, przetarcie plastików, mycie szyb i kokpitu) oraz mycie podstawowe nadwozia, felg i szyb z osuszeniem. Cena zależy od rozmiaru auta.",
      },
      {
        q: "Czy cena z kalkulatora jest ostateczna?",
        a: "To cena orientacyjna. Dokładną kwotę potwierdzamy po obejrzeniu auta, bo zależy od jego stanu i wielkości.",
      },
      {
        q: "Czy mogę połączyć dowolne usługi?",
        a: "Tak. W kalkulatorze niektóre usługi dobierają się automatycznie, np. polerowanie wymaga dekontaminacji lakieru, bo bez niej nie da się go wykonać bezpiecznie.",
      },
    ],
    related: ["czyszczenie-wnetrza", "mycie-detailingowe"],
    shopBlurb: "Chcesz dbać o auto między wizytami? Zestawy z naszego sklepu to gotowy komplet do pielęgnacji wnętrza i nadwozia.",
    image: { src: "/zdjecia/mx5_strona_www_2026.jpg", alt: "Mazda MX-5 po kompleksowym myciu i zabezpieczeniu" },
  },
];

export function servicePage(slug: string): ServicePage | undefined {
  return SERVICE_PAGES.find((p) => p.slug === slug);
}

export function servicesOnPage(slug: ServicePageSlug): Service[] {
  return SERVICE_IDS.map((id) => SERVICES[id]).filter((s) => s.page === slug);
}

export const SERVICE_PAGE_PATH = (slug: ServicePageSlug) => `/uslugi/${slug}`;
