import { execFileSync, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { chmodSync, mkdtempSync, renameSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const CMS_DIR = fileURLToPath(new URL("..", import.meta.url));
const SITE_DIR = path.join(CMS_DIR, "..");
const OUT_DIR = path.join(CMS_DIR, "public/api/instrukcja");
const PANEL_URL = "http://localhost:3100";
const SITE_URL = "http://127.0.0.1:3000";
const PANEL = process.env.PANEL_PATH || "/studio-lokalny";
const RUN = randomBytes(4).toString("hex");
const OWNER = `zrzuty-${RUN}@studio.test`;
const PREVIEW_EMAIL = `zrzuty-podglad-${RUN}@studio.test`;
const PASSWORD = `Zr-${randomBytes(18).toString("base64url")}`;
const PREVIEW_SECRET = randomBytes(32).toString("base64");
const PREVIEW_KEY = randomBytes(24).toString("hex");
const STARTED = new Date().toISOString();

const databaseHost = new URL(process.env.DATABASE_URI || "postgres://brak").hostname;
if (!["localhost", "127.0.0.1"].includes(databaseHost)) {
  throw new Error("Zrzuty robimy tylko na lokalnej bazie (DATABASE_URI na localhost).");
}

async function assertFree(url) {
  const taken = await fetch(url).then(
    () => true,
    () => false,
  );
  if (taken) throw new Error(`Zatrzymaj serwer działający pod ${url} i uruchom skrypt ponownie.`);
}

function start(cwd, args, env) {
  return spawn(path.join(cwd, "node_modules/.bin/next"), args, {
    cwd,
    env: { ...process.env, NODE_OPTIONS: "--no-deprecation", ...env },
    stdio: "ignore",
    detached: true,
  });
}

function stop(server) {
  if (!server?.pid) return;
  try {
    process.kill(-server.pid, "SIGTERM");
  } catch (error) {
    if (error.code !== "ESRCH") throw error;
  }
}

async function waitFor(url) {
  const until = Date.now() + 300_000;
  while (Date.now() < until) {
    const ready = await fetch(url).then(
      (response) => response.ok,
      () => false,
    );
    if (ready) return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Serwer nie odpowiada: ${url}`);
}

function account(action, email, extra = {}) {
  execFileSync(path.join(CMS_DIR, "node_modules/.bin/payload"), ["run", "e2e/konto-testowe.ts"], {
    cwd: CMS_DIR,
    env: {
      ...process.env,
      NODE_OPTIONS: "--no-deprecation",
      TOTP_DISABLED: "1",
      E2E_AKCJA: action,
      E2E_EMAIL: email,
      ...extra,
    },
    stdio: "pipe",
  });
}

const created = [];

async function api(page, method, url, data) {
  const response = await page.request.fetch(url, { method, data, headers: { Origin: PANEL_URL } });
  if (!response.ok()) throw new Error(`${method} ${url}: ${response.status()} ${await response.text()}`);
  return response.json();
}

async function createDoc(page, collection, data, query = "") {
  const { doc } = await api(page, "POST", `/api/${collection}${query}`, data);
  created.push({ collection, id: doc.id });
  return doc;
}

async function open(page, url) {
  await page.goto(`${PANEL}${url}`);
  await page.waitForLoadState("networkidle");
  await page.addStyleTag({ content: "nextjs-portal,.payload-toast-container{display:none!important}" });
  await page.waitForTimeout(1200);
}

async function scrollTo(page, locator, offset = 90) {
  await locator.first().waitFor();
  await locator.first().evaluate((element, top) => {
    window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - top);
  }, offset);
  await page.waitForTimeout(600);
}

async function shot(page, name) {
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(400);
  const file = path.join(workDir, `${name}.webp`);
  await sharp(await page.screenshot({ animations: "disabled" }))
    .webp({ quality: 74 })
    .toFile(file);
  console.log(`${name}.webp ${Math.round(statSync(file).size / 1024)} KB`);
}

async function session(browser, options) {
  const context = await browser.newContext({ baseURL: PANEL_URL, locale: "pl-PL", timezoneId: "Europe/Warsaw", ...options });
  const page = await context.newPage();
  await api(page, "POST", "/api/uzytkownicy/login", { email: OWNER, password: PASSWORD });
  return page;
}

async function phoneShots(browser, photo) {
  const viewport = { width: 390, height: 620 };
  const guest = await browser.newContext({ baseURL: PANEL_URL, locale: "pl-PL", viewport, deviceScaleFactor: 2 });
  const login = await guest.newPage();
  await open(login, "/login");
  await shot(login, "logowanie");
  await guest.close();

  const page = await session(browser, { viewport, deviceScaleFactor: 2 });
  const month = 30 * 24 * 60 * 60 * 1000;

  const offer = await createDoc(page, "oferty", {
    tytul: "Zimowe zabezpieczenie lakieru",
    zajawka: "Mycie, dekontaminacja i wosk, który chroni lakier przez całą zimę.",
    zdjecie: photo.id,
    cena: { rodzaj: "procent", procent: 10 },
    od: new Date(Date.now() - month).toISOString(),
    do: new Date(Date.now() + month).toISOString(),
    naGlownej: true,
    _status: "published",
  });
  await api(page, "PATCH", `/api/oferty/${offer.id}`, { etykieta: "Tylko zimą", _status: "published" });
  const bar = await createDoc(page, "paski", {
    tekst: "Rabat 10% na pranie tapicerki do niedzieli",
    ikona: "procent",
    od: new Date(Date.now() - month).toISOString(),
    do: new Date(Date.now() + month).toISOString(),
    _status: "published",
  });
  const project = await createDoc(
    page,
    "realizacje",
    {
      tytul: "Korekta i zabezpieczenie",
      auto: "Mazda MX-5",
      zdjecia: [photo.id],
      uslugi: [{ nazwa: "Korekta lakieru one step" }, { nazwa: "Powłoka ceramiczna" }],
      naGlownej: true,
      _status: "draft",
    },
    "?draft=true",
  );

  await open(page, "");
  await scrollTo(page, page.getByRole("heading", { name: "Teraz na stronie" }), 260);
  await shot(page, "pulpit");

  await open(page, `/collections/oferty/${offer.id}`);
  await shot(page, "oferta-formularz");
  await scrollTo(page, page.getByText("Widoczna od", { exact: true }));
  await shot(page, "oferta-terminy");

  await open(page, `/collections/paski/${bar.id}`);
  await scrollTo(page, page.getByText("Podgląd paska", { exact: true }), 140);
  await shot(page, "pasek-tresc");
  await page.getByRole("button", { name: "Wygląd i ruch" }).click();
  await scrollTo(page, page.getByRole("button", { name: "Wygląd i ruch" }));
  await shot(page, "pasek-ruch");

  await open(page, "/collections/media/create");
  await page.locator(".file-field input[type=file]").setInputFiles(path.join(SITE_DIR, "public", photo.source));
  await page.locator("#field-alt").fill("Mazda MX-5 po korekcie lakieru");
  await page.waitForTimeout(1500);
  await shot(page, "zdjecie-dodawanie");

  await open(page, `/collections/media/${photo.id}`);
  await scrollTo(page, page.getByRole("heading", { name: "Jak zdjęcie wypadnie na stronie" }), 70);
  await shot(page, "zdjecie-kadr");

  await open(page, "/globals/strona-glowna");
  await shot(page, "strona-glowna-lista");
  await page.locator(".blocks-field__row .collapsible__toggle").nth(2).click();
  await scrollTo(page, page.locator(".blocks-field__row").nth(2));
  await shot(page, "strona-glowna-sekcja");

  await open(page, `/collections/realizacje/${project.id}`);
  await scrollTo(page, page.getByRole("button", { name: "Opublikuj zmiany" }), 80);
  await shot(page, "realizacja");

  await open(page, `/collections/oferty/${offer.id}/versions`);
  await page.locator("tbody tr", { hasText: "Wcześniej opublikowane" }).last().locator("a").click();
  await page.getByRole("button", { name: "Przywróć tę wersję" }).waitFor();
  await page.waitForTimeout(1500);
  await shot(page, "wersje");

  await api(page, "PATCH", `/api/oferty/${offer.id}?draft=true`, { tytul: "Zimowe zabezpieczenie lakieru i szyb" });
  await open(page, `/collections/oferty/${offer.id}`);
  await shot(page, "podglad-status");

  await api(page, "PATCH", `/api/paski/${bar.id}`, { deletedAt: new Date().toISOString() });
  await open(page, `/collections/paski/trash/${bar.id}`);
  await page.getByRole("button", { name: "Przywróć", exact: true }).first().click();
  await page.getByText("Przywróć jako opublikowaną wersję").waitFor();
  await shot(page, "kosz");

  await open(page, "/globals/dane-firmy");
  await shot(page, "dane-firmy");

  return { page, offer };
}

async function keepDraftModeInFrame(page) {
  const preview = page.locator("#live-preview-iframe");
  await preview.waitFor({ state: "attached" });
  const src = await preview.getAttribute("src");
  const visit = await page.context().newPage();
  await visit.goto(src, { waitUntil: "load", timeout: 240_000 });
  await visit.close();
  const cookie = (await page.context().cookies(SITE_URL)).find(({ name }) => name === "__prerender_bypass");
  if (!cookie) throw new Error("Podgląd strony nie włączył trybu szkicu.");
  await page.context().addCookies([{ ...cookie, sameSite: "None", secure: true }]);
  await preview.evaluate((element, url) => {
    element.src = url;
  }, src);
}

async function desktopShots(browser, offer) {
  const page = await session(browser, { viewport: { width: 1200, height: 750 } });

  await open(page, `/collections/oferty/${offer.id}`);
  await page.locator(".live-preview-toggler").first().click();
  await page.locator(".live-preview-toolbar-controls__breakpoint button").first().click();
  await page.locator(".popup__content").getByText("Telefon", { exact: true }).click();
  await keepDraftModeInFrame(page);
  const frame = page.frameLocator("#live-preview-iframe");
  await frame.getByRole("heading", { level: 1 }).waitFor({ timeout: 240_000 });
  await page.waitForTimeout(4000);
  await frame.locator("body").evaluate(() => {
    document.querySelector("nextjs-portal")?.remove();
  });
  await shot(page, "podglad-komputer");
}

async function cleanUp(page) {
  for (const { collection, id } of created.reverse()) {
    const trash = collection === "podstrony-uslug" ? "" : "?trash=true";
    await api(page, "DELETE", `/api/${collection}/${id}${trash}`);
  }
}

await assertFree(`${PANEL_URL}${PANEL}/login`);
await assertFree(SITE_URL);
const workDir = mkdtempSync(path.join(CMS_DIR, ".zrzuty-"));

let panel;
let site;
let browser;
let owner;
try {
  account("utworz", OWNER, { E2E_HASLO: PASSWORD, E2E_ROLA: "wlasciciel" });
  panel = start(CMS_DIR, ["dev", "--port", "3100"], { TOTP_DISABLED: "1", SITE_URL, PREVIEW_SECRET });
  await waitFor(`${PANEL_URL}${PANEL}/login`);
  browser = await chromium.launch();
  owner = await session(browser, {});
  await createDoc(owner, "uzytkownicy", {
    email: PREVIEW_EMAIL,
    password: PASSWORD,
    rola: "podglad",
    enableAPIKey: true,
    apiKey: PREVIEW_KEY,
  });
  site = start(SITE_DIR, ["dev", "--port", "3000", "--hostname", "127.0.0.1"], {
    CMS_URL: PANEL_URL,
    CMS_PREVIEW_API_KEY: PREVIEW_KEY,
    PREVIEW_SECRET,
  });
  await waitFor(SITE_URL);

  const alt = encodeURIComponent("Mazda MX-5 po usłudze");
  const { docs } = await api(owner, "GET", `/api/media?where[alt][like]=${alt}&limit=1&depth=0`);
  if (!docs[0]) throw new Error("Brak danych z seeda. Uruchom najpierw `npm run seed`.");
  const photo = { id: docs[0].id, source: "zdjecia/mx5_strona_www_2026.jpg" };

  const { offer } = await phoneShots(browser, photo);
  await desktopShots(browser, offer);
  chmodSync(workDir, 0o755);
  rmSync(OUT_DIR, { recursive: true, force: true });
  renameSync(workDir, OUT_DIR);
} finally {
  rmSync(workDir, { recursive: true, force: true });
  try {
    if (owner) await cleanUp(owner);
  } finally {
    await browser?.close();
    stop(panel);
    stop(site);
    account("usun", OWNER, { E2E_OD: STARTED });
  }
}
