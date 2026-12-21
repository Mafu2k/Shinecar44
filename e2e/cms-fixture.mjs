import { createServer } from "node:http";

const PORT = Number(process.env.PORT ?? 3191);
const API_KEY = process.env.CMS_API_KEY ?? "klucz-e2e";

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

const json = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

const readBody = (req) =>
  new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => resolve(data));
  });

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

  if (url.pathname === "/api/paski" && req.method === "GET") {
    if (req.headers.authorization !== `uzytkownicy API-Key ${API_KEY}`) return json(res, 403, { errors: [] });
    return json(res, 200, {
      docs: bars,
      hasNextPage: false,
      hasPrevPage: false,
      limit: 100,
      nextPage: null,
      page: 1,
      pagingCounter: 1,
      prevPage: null,
      totalDocs: bars.length,
      totalPages: 1,
    });
  }

  json(res, 404, { errors: [{ message: "Not Found" }] });
});

server.listen(PORT, "127.0.0.1");
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.close(() => process.exit(0)));
