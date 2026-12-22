import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";

const PORT = Number(process.env.PORT ?? 3191);
const API_KEY = process.env.CMS_API_KEY ?? "klucz-e2e";
const PREVIEW_KEY = process.env.CMS_PREVIEW_API_KEY ?? "klucz-podgladu-e2e";

const HOUR = 3_600_000;
const startedAt = Date.now();
const iso = (ms) => new Date(ms).toISOString();

const base = {
  tempo: "normalne",
  od: null,
  do: null,
  odliczanie: false,
  gdzie: "wszedzie",
  strony: [],
  zamykany: true,
  createdAt: iso(startedAt - 48 * HOUR),
  deletedAt: null,
  _status: "published",
};
const link = (rodzaj, extra = {}) => ({ rodzaj, sciezka: null, oferta: null, url: null, ...extra });

export function defaultBars() {
  return [
    {
      ...base,
      id: 1,
      _order: "a0",
      tekst: "Rabat 10% na pranie tapicerki do niedzieli",
      link: link("oferta", {
        oferta: { id: 1, tytul: "Voucher podarunkowy", adres: "voucher-podarunkowy", od: null, do: null },
      }),
      ikona: "procent",
      kolor: "czerwony",
      animacja: "przewijanie",
      do: iso(startedAt + 52 * HOUR + 5 * 60_000),
      odliczanie: true,
      gdzie: "wybrane",
      strony: ["/"],
      updatedAt: iso(startedAt - 2 * HOUR),
    },
    {
      ...base,
      id: 2,
      _order: "a1",
      tekst: "Voucher podarunkowy na święta",
      link: link("podstrona", { sciezka: "/voucher" }),
      ikona: "prezent",
      kolor: "grafit",
      animacja: "przenikanie",
      gdzie: "wybrane",
      strony: ["/", "/kontakt", "/oferty", "/voucher"],
      updatedAt: iso(startedAt - HOUR),
    },
    {
      ...base,
      id: 3,
      _order: "a2",
      tekst: "Od jutra nowe godziny otwarcia",
      link: link("brak"),
      ikona: "zegar",
      kolor: "czarny",
      animacja: "wjazd",
      od: iso(startedAt + 24 * HOUR),
      gdzie: "wybrane",
      strony: ["/o-nas"],
      updatedAt: iso(startedAt - HOUR),
    },
  ];
}

let bars = process.env.PASKI_NA_STARCIE === "brak" ? [] : defaultBars();

const media = (id, name, width, height, alt) => ({
  id,
  alt,
  url: `/api/media/file/${name}.webp`,
  filename: `${name}.webp`,
  mimeType: "image/webp",
  width,
  height,
  focalX: 50,
  focalY: 50,
  sizes: {},
  deletedAt: null,
});

export function defaultProjects() {
  const meta = { naGlownej: true, _status: "published", deletedAt: null, createdAt: iso(startedAt), updatedAt: iso(startedAt) };
  return [
    {
      ...meta,
      id: 1,
      _order: "a0",
      tytul: "Powłoka ceramiczna i korekta",
      auto: "Porsche 911 Carrera",
      zdjecia: [
        media(11, "porsche-przod", 1200, 1500, "Porsche 911 po korekcie lakieru"),
        12,
        media(13, "porsche-wnetrze", 1200, 900, "Wnętrze Porsche 911 po praniu"),
      ],
      uslugi: [
        { id: "u1", nazwa: "Dwuetapowa korekta lakieru" },
        { id: "u2", nazwa: "Powłoka ceramiczna na lakier" },
      ],
    },
    {
      ...meta,
      id: 2,
      _order: "a1",
      tytul: "Pranie tapicerki",
      auto: "Skoda Octavia",
      zdjecia: [21],
      uslugi: [{ id: "u3", nazwa: "Pranie foteli" }],
    },
  ];
}

let projects = null;

export function defaultHomeLayout() {
  const block = (id, blockType, extra = {}) => ({ id, blockName: null, blockType, ukryty: false, ...extra });
  return {
    id: 1,
    globalType: "strona-glowna",
    _status: "published",
    createdAt: iso(startedAt),
    updatedAt: iso(startedAt),
    bloki: [
      block("b1", "uslugi", { tlo: "czarne", tytul: "Co robimy w studiu" }),
      block("b2", "zacheta", { tlo: "ciemne", tytul: "Zadzwoń i umów termin", tekst: "Oddzwonimy jeszcze dziś." }),
      block("b3", "opinie", { tlo: "sciana", ukryty: true }),
      block("b4", "oferty", { tlo: "czarne", tytul: "Oferty specjalne", liczba: 3 }),
      block("b5", "o-nas", {
        tlo: "sciana",
        zdjecie: null,
        tytul: "Kim jesteśmy",
        akapity: [{ id: "a1", tekst: "Studio detailingu w Knurowie, prowadzone z pasji do aut." }],
        filary: [{ id: "f1", tytul: "Produkty premium", tekst: null }],
        przycisk: link("podstrona", { sciezka: "/o-nas" }),
      }),
      block("b6", "naglowek", {
        tlo: "czarne",
        ukryty: true,
        zdjecie: media(31, "hala", 2400, 1350, "Hala studia"),
        tytul: "Ukryty nagłówek",
        podtytul: null,
        opis: null,
        przyciski: [],
      }),
      block("b7", "realizacje", { tlo: "ciemne", tytul: "Nasze auta", liczba: 2, uklad: "rowno" }),
      block("b8", "kalkulator", { tlo: "ciemne" }),
      block("b9", "sklep", { tlo: "ciemne" }),
    ],
  };
}

const photo = (id, file, width, height, alt, focalX = 50, focalY = 50) => ({
  ...media(id, "x", width, height, alt),
  url: `/api/media/file/${file}`,
  filename: file,
  mimeType: file.endsWith(".webp") ? "image/webp" : "image/jpeg",
  focalX,
  focalY,
});

export function newBlocksLayout() {
  const block = (id, blockType, extra = {}) => ({ id, blockName: null, blockType, ukryty: false, ...extra });
  const tile = (id, zdjecie, tytul, extra = {}) => ({ id, zdjecie, tytul, tekst: null, link: link("brak"), rozmiar: "zwykly", ...extra });
  return {
    id: 1,
    globalType: "strona-glowna",
    _status: "published",
    createdAt: iso(startedAt),
    updatedAt: iso(startedAt),
    bloki: [
      block("n1", "baner", {
        tlo: "czarne",
        zdjecie: photo(41, "polerki-hero.webp", 2400, 1309, "Polerki na lakierze w studiu", 55, 50),
        haslo: "Zima nie musi zjadać lakieru",
        opis: "Powłoka ceramiczna przed sezonem soli. Termin w tym tygodniu.",
        przycisk: link("podstrona", { sciezka: "/kalkulator", etykieta: "Sprawdź cenę" }),
      }),
      block("n2", "kafelki", {
        tlo: "ciemne",
        tytul: "Czym się zajmujemy",
        uklad: "mozaika",
        kafelki: [
          tile("t1", photo(42, "defender.webp", 2000, 1500, "Land Rover Defender po myciu"), "Mycie detailingowe", {
            tekst: "Ręcznie, dwoma wiadrami, z dekontaminacją lakieru.",
            link: link("podstrona", { sciezka: "/uslugi" }),
            rozmiar: "szeroki",
          }),
          tile("t2", photo(43, "mercedes_strona_www_2026.jpg", 1330, 2106, "Mercedes w studiu"), "Folia PPF", {
            tekst: "Przezroczysta ochrona przed odpryskami.",
            rozmiar: "wysoki",
          }),
          tile("t3", 44, "Zdjęcie w koszu", { rozmiar: "szeroki" }),
          tile("t4", photo(45, "miata_strona_www_2026.jpg", 1387, 1755, "Mazda MX-5 po korekcie"), "Korekta lakieru", {
            link: link("telefon", { url: "+48 537 897 951" }),
          }),
          tile("t5", photo(46, "lexus_strona_www_2026.jpg", 1648, 1536, "Lexus IS po oklejeniu"), "Oklejanie"),
          tile("t6", photo(47, "mx5_strona_www_2026.jpg", 1182, 1086, "Mazda MX-5 z boku"), "Pranie tapicerki", {
            tekst: "Fotele, podsufitka i dywaniki.",
          }),
        ],
      }),
      block("n3", "zdjecie-z-tekstem", {
        tlo: "sciana",
        zdjecie: photo(48, "studio.webp", 1672, 941, "Studio od środka", 50, 50),
        strona: "prawo",
        tytul: "Jak wygląda wizyta",
        akapity: [
          { id: "z1", tekst: "Najpierw oglądamy auto w świetle lamp i mówimy, co da się zrobić." },
          { id: "z2", tekst: "Potem dostajesz wycenę i termin. Auto odbierasz umyte, z opisem tego, co zrobiliśmy." },
        ],
        przycisk: link("podstrona", { sciezka: "/kontakt", etykieta: "Umów oględziny" }),
      }),
      block("n4", "oferty", { tlo: "czarne", tytul: "Oferty specjalne", liczba: 3 }),
      block("n5", "kafelki", {
        tlo: "ciemne",
        tytul: "Ostatnie auta",
        uklad: "kolumny-3",
        kafelki: [
          tile("c1", photo(51, "lexus_strona_www_2026.jpg", 1648, 1536, "Lexus IS"), "Lexus IS", { rozmiar: "szeroki" }),
          tile("c2", photo(52, "mercedes_strona_www_2026.jpg", 1330, 2106, "Mercedes"), "Mercedes", { rozmiar: "wysoki" }),
          tile("c3", photo(53, "miata_strona_www_2026.jpg", 1387, 1755, "Mazda MX-5"), "Mazda MX-5"),
          tile("c4", photo(54, "defender.webp", 2000, 1500, "Defender"), "Oferta, która minęła", {
            link: link("oferta", { oferta: { id: 7, tytul: "Stara", adres: "stara-oferta", od: null, do: iso(startedAt - 24 * HOUR) } }),
          }),
          tile("c5", photo(55, "mx5_strona_www_2026.jpg", 1182, 1086, "Mazda MX-5 z boku"), "Oferta, która trwa", {
            link: link("oferta", { oferta: { id: 8, tytul: "Nowa", adres: "nowa-oferta", od: null, do: iso(startedAt + 24 * HOUR) } }),
          }),
        ],
      }),
    ],
  };
}

export function offerButtonsLayout() {
  const block = (id, blockType, extra = {}) => ({ id, blockName: null, blockType, ukryty: false, ...extra });
  const active = { id: 8, tytul: "Nowa", adres: "nowa-oferta", od: null, do: iso(startedAt + 48 * HOUR) };
  const ended = { id: 7, tytul: "Stara", adres: "stara-oferta", od: null, do: iso(startedAt - 24 * HOUR) };
  return {
    id: 1,
    globalType: "strona-glowna",
    _status: "published",
    createdAt: iso(startedAt),
    updatedAt: iso(startedAt),
    bloki: [
      block("p1", "naglowek", {
        tlo: "czarne",
        zdjecie: photo(71, "polerki-hero.webp", 2400, 1309, "Polerki na lakierze w studiu", 55, 50),
        tytul: "Promocja na zimę\nw studiu",
        podtytul: "Auto detailing w Knurowie",
        opis: "Powłoka ceramiczna przed sezonem soli.",
        przyciski: [
          { id: "pp1", link: link("oferta", { oferta: active, etykieta: "Zobacz promocję" }) },
          { id: "pp2", link: link("podstrona", { sciezka: "/kontakt", etykieta: "Kontakt" }) },
        ],
      }),
      block("p2", "baner", {
        tlo: "czarne",
        zdjecie: photo(72, "defender.webp", 2000, 1500, "Land Rover Defender po myciu"),
        haslo: "Baner z promocją",
        opis: "Termin w tym tygodniu.",
        przycisk: link("oferta", { oferta: active, etykieta: "Promocja z banera" }),
      }),
      block("p3", "zdjecie-z-tekstem", {
        tlo: "sciana",
        zdjecie: photo(73, "studio.webp", 1672, 941, "Studio od środka"),
        strona: "lewo",
        tytul: "Oferta, która minęła",
        akapity: [{ id: "z1", tekst: "Przycisk do oferty po jej końcu nie pokazuje się." }],
        przycisk: link("oferta", { oferta: ended, etykieta: "Stara promocja" }),
      }),
    ],
  };
}

let homeLayout = null;

const draftOffer = (id, tytul, adres, extra = {}) => ({
  id,
  _order: `a${id}`,
  tytul,
  adres,
  zajawka: "Oferta jeszcze nieopublikowana.",
  opis: null,
  opisHtml: "<p>Szkic oferty.</p>",
  zdjecie: photo(61, "defender.webp", 2000, 1500, "Land Rover Defender po myciu"),
  galeria: [],
  etykieta: null,
  cena: { rodzaj: "procent", procent: 10, kwota: null, bylo: null, jest: null },
  usluga: null,
  warunki: null,
  przycisk: { rodzaj: "telefon", wiadomosc: null, url: null, etykieta: null },
  od: null,
  do: null,
  naGlownej: true,
  seo: { tytul: null, opis: null, obrazek: null },
  _status: "draft",
  deletedAt: null,
  createdAt: iso(startedAt),
  updatedAt: iso(startedAt),
  ...extra,
});

const draftOffers = () => [
  draftOffer(21, "Szkic oferty na stronę główną", "szkic-oferty"),
  draftOffer(22, "Zimowa oferta od przyszłego tygodnia", "zimowa-oferta", {
    od: iso(startedAt + 7 * 24 * HOUR),
    naGlownej: false,
  }),
  draftOffer(23, "Zimowe zabezpieczenie lakieru", "zimowe-zabezpieczenie", { naGlownej: false }),
];

const unsavedCompany = { globalType: "dane-firmy" };
let company = unsavedCompany;

const PAGE_SLUGS = ["o-nas", "voucher", "sklep"];
let pages = {};
const draftPages = {
  voucher: { globalType: "voucher", _status: "draft", tytul: "Szkic vouchera na święta", wstep: "Tekst ze szkicu, jeszcze nieopublikowany." },
};
let servicePages = [];

export function defaultSnapshot() {
  const block = (id, blockType, extra = {}) => ({ id, blockName: null, blockType, ukryty: false, ...extra });
  const offer = {
    id: 9,
    _order: "a0",
    tytul: "Migawka testowa",
    adres: "migawka-testowa",
    zajawka: "Oferta z ostatniej opublikowanej wersji panelu.",
    opis: null,
    opisHtml: "<p>Oferta z migawki.</p>",
    zdjecie: photo(61, "defender.webp", 2000, 1500, "Land Rover Defender po myciu"),
    galeria: [],
    etykieta: "Z migawki",
    cena: { rodzaj: "procent", procent: 15, kwota: null, bylo: null, jest: null },
    usluga: null,
    warunki: null,
    przycisk: { rodzaj: "telefon", wiadomosc: null, url: null, etykieta: null },
    od: null,
    do: null,
    naGlownej: true,
    seo: { tytul: null, opis: null, obrazek: null },
    _status: "published",
    deletedAt: null,
    createdAt: iso(startedAt),
    updatedAt: iso(startedAt),
  };
  return {
    version: 1,
    generatedAt: iso(startedAt),
    oferty: list([offer]),
    paski: list([{ ...defaultBars()[1], tekst: "Pasek z migawki" }]),
    realizacje: list(defaultProjects()),
    "strona-glowna": {
      id: 1,
      globalType: "strona-glowna",
      _status: "published",
      createdAt: iso(startedAt),
      updatedAt: iso(startedAt),
      bloki: [
        block("s1", "uslugi", { tlo: "czarne", tytul: "Usługi z migawki" }),
        block("s2", "oferty", { tlo: "czarne", tytul: "Oferty specjalne", liczba: 3 }),
        block("s3", "realizacje", { tlo: "ciemne", tytul: "Auta z migawki", liczba: 2, uklad: "rowno" }),
        block("s4", "zacheta", { tlo: "ciemne", tytul: "Zadzwoń, umówimy termin", tekst: "Oddzwonimy jeszcze dziś." }),
      ],
    },
  };
}

let snapshot = null;

let outage = false;

const json = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

const list = (docs) => ({
  docs,
  hasNextPage: false,
  hasPrevPage: false,
  limit: 100,
  nextPage: null,
  page: 1,
  pagingCounter: 1,
  prevPage: null,
  totalDocs: docs.length,
  totalPages: 1,
});

const readBody = (req) =>
  new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => resolve(data));
  });

const reader = (req) => {
  if (req.headers.authorization === `uzytkownicy API-Key ${API_KEY}`) return "strona";
  if (req.headers.authorization === `uzytkownicy API-Key ${PREVIEW_KEY}`) return "podglad";
  return null;
};

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);

  if (url.pathname === "/__fixture" && req.method === "GET") return json(res, 200, { ok: true });

  if (url.pathname === "/__fixture/zmien" && req.method === "POST") {
    const { id } = JSON.parse((await readBody(req)) || "{}");
    bars = bars.map((bar) => (bar.id === id ? { ...bar, updatedAt: new Date().toISOString() } : bar));
    return json(res, 200, { ok: true });
  }
  if (url.pathname === "/__fixture/paski" && req.method === "POST") {
    const body = (await readBody(req)).trim();
    bars = body ? JSON.parse(body) : defaultBars();
    return json(res, 200, { ok: true });
  }

  if (url.pathname === "/__fixture/realizacje" && req.method === "POST") {
    const body = (await readBody(req)).trim();
    projects = body ? JSON.parse(body) : defaultProjects();
    return json(res, 200, { ok: true });
  }

  if (url.pathname === "/__fixture/strona-glowna" && req.method === "POST") {
    const body = (await readBody(req)).trim();
    const presets = { "nowe-bloki": newBlocksLayout, "przyciski-ofert": offerButtonsLayout };
    const preset = (presets[url.searchParams.get("uklad")] ?? defaultHomeLayout)();
    homeLayout = body ? JSON.parse(body) : preset;
    return json(res, 200, { ok: true });
  }

  if (url.pathname === "/__fixture/strony" && req.method === "POST") {
    const body = (await readBody(req)).trim();
    pages = body ? JSON.parse(body) : {};
    return json(res, 200, { ok: true });
  }

  if (url.pathname === "/__fixture/podstrony" && req.method === "POST") {
    const body = (await readBody(req)).trim();
    servicePages = body ? JSON.parse(body).docs : [];
    return json(res, 200, { ok: true });
  }

  if (url.pathname === "/__fixture/dane-firmy" && req.method === "POST") {
    const body = (await readBody(req)).trim();
    company = body ? JSON.parse(body) : unsavedCompany;
    return json(res, 200, { ok: true });
  }

  if (url.pathname === "/__fixture/migawka" && req.method === "POST") {
    const body = (await readBody(req)).trim();
    snapshot = body ? JSON.parse(body) : defaultSnapshot();
    return json(res, 200, { ok: true });
  }
  if (url.pathname === "/__fixture/awaria" && req.method === "POST") {
    outage = JSON.parse((await readBody(req)) || "{}").on === true;
    return json(res, 200, { ok: true });
  }
  if (url.pathname === "/migawka/tresci.json" && req.method === "GET") {
    return snapshot === null ? json(res, 404, { errors: [] }) : json(res, 200, snapshot);
  }
  if (outage && url.pathname.startsWith("/api/")) return json(res, 503, { errors: [{ message: "Service Unavailable" }] });

  if (url.pathname === "/api/globals/strona-glowna" && req.method === "GET" && homeLayout !== null) {
    if (reader(req) === null) return json(res, 403, { errors: [] });
    return json(res, 200, homeLayout);
  }

  if (url.pathname === "/api/globals/dane-firmy" && req.method === "GET") {
    if (reader(req) === null) return json(res, 403, { errors: [] });
    return json(res, 200, company);
  }

  const slug = PAGE_SLUGS.find((name) => url.pathname === `/api/globals/${name}`);
  if (slug && req.method === "GET") {
    if (reader(req) === null) return json(res, 403, { errors: [] });
    const wantsDraft = reader(req) === "podglad" && url.searchParams.get("draft") === "true";
    return json(res, 200, (wantsDraft && draftPages[slug]) || pages[slug] || { globalType: slug });
  }

  const file = url.pathname.match(/^\/api\/media\/file\/([a-z0-9_.-]+\.(?:webp|jpg))$/)?.[1];
  if (file && req.method === "GET") {
    try {
      const data = await readFile(path.join(import.meta.dirname, "..", "public", "zdjecia", file));
      res.writeHead(200, { "content-type": file.endsWith(".webp") ? "image/webp" : "image/jpeg" });
      return res.end(data);
    } catch {
      return json(res, 404, { errors: [{ message: "Not Found" }] });
    }
  }

  if (url.pathname === "/api/realizacje" && req.method === "GET" && projects !== null) {
    if (reader(req) === null) return json(res, 403, { errors: [] });
    return json(res, 200, list(projects));
  }

  if (url.pathname === "/api/podstrony-uslug" && req.method === "GET") {
    if (reader(req) === null) return json(res, 403, { errors: [] });
    return json(res, 200, list(servicePages));
  }

  if (url.pathname === "/api/paski" && req.method === "GET") {
    if (reader(req) === null) return json(res, 403, { errors: [] });
    return json(res, 200, list(bars));
  }

  if (url.pathname === "/api/oferty" && req.method === "GET" && reader(req) === "podglad") {
    if (url.searchParams.get("draft") === "true") return json(res, 200, list(draftOffers()));
  }

  json(res, 404, { errors: [{ message: "Not Found" }] });
});

server.listen(PORT, "127.0.0.1");
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.close(() => process.exit(0)));
