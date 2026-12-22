import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type Locator, type Page, type Request } from "@playwright/test";
import sharp from "sharp";

const CMS_DIR = fileURLToPath(new URL("..", import.meta.url));
const PANEL = process.env.PANEL_PATH || "/studio-lokalny";
const RUN = randomBytes(4).toString("hex");
const EMAIL = `e2e-zdjecia-${RUN}@studio.test`;
const PASSWORD = `Zd-${randomBytes(18).toString("base64url")}`;
const ALT = `Zdjęcie testowe e2e ${RUN}`;
const STARTED = new Date().toISOString();
const UPLOAD_LIMIT = 4_000_000;
const STATUS_TEXT = "Zmniejszam zdjęcie…";
const SENT_NAME = "IMG_0001.jpg";

function account(action: "utworz" | "usun", extra: Record<string, string>) {
  execFileSync(`${CMS_DIR}node_modules/.bin/payload`, ["run", "e2e/konto-testowe.ts"], {
    cwd: CMS_DIR,
    env: {
      ...process.env,
      NODE_OPTIONS: "--no-deprecation",
      TOTP_DISABLED: "1",
      E2E_AKCJA: action,
      E2E_EMAIL: EMAIL,
      ...extra,
    },
    stdio: "pipe",
  });
}

async function iphonePhoto(): Promise<Buffer> {
  const width = 4032;
  const height = 3024;
  const raw = Buffer.alloc(width * height * 3);
  let seed = 1;
  const noise = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return Math.round((seed / 0x7fffffff - 0.5) * 100);
  };
  for (let y = 0; y < height; y++) {
    const base = y < height / 2 ? [200, 40, 40] : [40, 40, 200];
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      for (let c = 0; c < 3; c++) raw[i + c] = Math.max(0, Math.min(255, base[c]! + noise()));
    }
  }
  return sharp(raw, { raw: { width, height, channels: 3 } })
    .jpeg({ quality: 94 })
    .withMetadata({ orientation: 6 })
    .toBuffer();
}

async function transparentPng(): Promise<Buffer> {
  const width = 4000;
  const height = 3000;
  const raw = Buffer.alloc(width * height * 4);
  let seed = 7;
  const noise = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return Math.round((seed / 0x7fffffff - 0.5) * 30);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const n = noise();
      raw[i] = 30 + n;
      raw[i + 1] = 160 + n;
      raw[i + 2] = 60 + n;
      raw[i + 3] = x < width / 2 ? 255 : 0;
    }
  }
  return sharp(raw, { raw: { width, height, channels: 4 } }).png().toBuffer();
}

let photoDir = "";
let photoPath = "";
let pngPath = "";

test.beforeAll(async () => {
  const photo = await iphonePhoto();
  expect(photo.length).toBeGreaterThan(7_500_000);
  photoDir = await mkdtemp(path.join(tmpdir(), "panel-e2e-"));
  photoPath = path.join(photoDir, "IMG_0001.jpeg");
  await writeFile(photoPath, photo);
  const png = await transparentPng();
  expect(png.length).toBeGreaterThan(UPLOAD_LIMIT);
  pngPath = path.join(photoDir, "grafika.png");
  await writeFile(pngPath, png);
  account("utworz", { E2E_HASLO: PASSWORD });
});

test.afterAll(async () => {
  account("usun", { E2E_ALT: ALT, E2E_OD: STARTED });
  if (photoDir) await rm(photoDir, { recursive: true, force: true });
});

async function login(page: Page) {
  const response = await page.request.post("/api/uzytkownicy/login", {
    data: { email: EMAIL, password: PASSWORD },
  });
  expect(response.ok()).toBe(true);
}

async function watchStatus(page: Page) {
  await page.evaluate((text) => {
    const w = window as typeof window & { statusSeen?: boolean };
    w.statusSeen = false;
    new MutationObserver(() => {
      const regions = Array.from(document.querySelectorAll('[role="status"]'));
      if (regions.some((el) => el.textContent?.includes(text))) w.statusSeen = true;
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  }, STATUS_TEXT);
}

async function statusWasShown(page: Page): Promise<boolean> {
  return page.evaluate(() => (window as typeof window & { statusSeen?: boolean }).statusSeen === true);
}

const isMediaCreate = (request: Request) =>
  request.method() === "POST" && new URL(request.url()).pathname === "/api/media";

async function saveAndCapture(page: Page, save: Locator) {
  const requestPromise = page.waitForRequest(isMediaCreate);
  const responsePromise = page.waitForResponse((response) => isMediaCreate(response.request()));
  await save.click();
  const request = await requestPromise;
  const response = await responsePromise;
  expect(response.status(), await response.text()).toBe(201);
  const sentBytes = Number(await request.headerValue("content-length"));
  const { doc } = (await response.json()) as {
    doc: { id: number; width: number; height: number; url: string; mimeType: string };
  };
  return { sentBytes, doc };
}

async function expectStoredPortrait(page: Page, doc: { width: number; height: number; url: string }) {
  expect(Math.max(doc.width, doc.height)).toBeLessThanOrEqual(2400);
  expect(doc.height).toBeGreaterThan(doc.width);
  const file = await page.request.get(doc.url);
  expect(file.ok()).toBe(true);
  const stored = await file.body();
  const { width = 0, height = 0 } = await sharp(stored).metadata();
  expect({ width, height }).toEqual({ width: doc.width, height: doc.height });
  const region = async (left: number) => {
    const crop = await sharp(stored)
      .extract({ left, top: Math.round(height * 0.4), width: Math.round(width * 0.2), height: Math.round(height * 0.2) })
      .toBuffer();
    const { channels } = await sharp(crop).stats();
    return { red: channels[0]!.mean, blue: channels[2]!.mean };
  };
  const right = await region(Math.round(width * 0.75));
  const left = await region(Math.round(width * 0.05));
  expect(right.red).toBeGreaterThan(right.blue + 80);
  expect(left.blue).toBeGreaterThan(left.red + 80);
}

function expectSentUnderLimit(sentBytes: number) {
  expect(sentBytes).toBeGreaterThan(100_000);
  expect(sentBytes).toBeLessThan(UPLOAD_LIMIT);
}

async function chooseFile(page: Page, scope: Page | Locator, file: string, sentName = SENT_NAME) {
  await expect(async () => {
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser", { timeout: 2_000 }),
      scope.getByRole("button", { name: "Wybierz plik" }).click({ timeout: 2_000 }),
    ]);
    await chooser.setFiles(file);
  }).toPass({ timeout: 60_000 });
  await expect(scope.locator(".file-field__filename")).toHaveValue(sentName, { timeout: 15_000 });
}

async function dropFile(page: Page, dropzone: Locator, file: string, name: string) {
  const bytes = (await readFile(file)).toString("base64");
  const dataTransfer = await page.evaluateHandle(
    ([base64, fileName]) => {
      const binary = atob(base64);
      const data = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i);
      const transfer = new DataTransfer();
      transfer.items.add(new File([data], fileName, { type: "image/jpeg" }));
      return transfer;
    },
    [bytes, name] as const,
  );
  const drawer = page.locator(".drawer--is-open");
  await expect(async () => {
    await dropzone.dispatchEvent("drop", { dataTransfer });
    await expect(drawer).toHaveCount(1, { timeout: 5_000 });
  }).toPass({ timeout: 60_000 });
  await expect(drawer.locator(".file-field__filename")).toHaveValue(SENT_NAME, { timeout: 15_000 });
}

test("zdjęcie 12 MP z telefonu w Bibliotece zdjęć: zmniejszone przed wysłaniem, zapisane pionowo", async ({
  page,
}) => {
  await login(page);
  await page.goto(`${PANEL}/collections/media/create`);
  await page.waitForLoadState("networkidle");
  await page.locator("#field-alt").fill(ALT);
  await watchStatus(page);

  await chooseFile(page, page, photoPath);
  expect(await statusWasShown(page)).toBe(true);
  await expect(page.getByRole("status").filter({ hasText: STATUS_TEXT })).toHaveCount(0);

  const { sentBytes, doc } = await saveAndCapture(page, page.locator("#action-save"));
  expectSentUnderLimit(sentBytes);
  await expectStoredPortrait(page, doc);
});

test("szuflada „Dodaj” z pola zdjęcia w ofercie też zmniejsza zdjęcie", async ({ page }) => {
  await login(page);
  await page.goto(`${PANEL}/collections/oferty/create`);
  await page.waitForLoadState("networkidle");
  const drawer = page.locator(".drawer--is-open");
  await expect(async () => {
    await page.locator("#field-zdjecie").getByRole("button", { name: "Dodaj", exact: true }).click();
    await expect(drawer).toHaveCount(1, { timeout: 2_000 });
  }).toPass({ timeout: 60_000 });
  await drawer.locator("#field-alt").fill(ALT);
  await watchStatus(page);

  await chooseFile(page, drawer, photoPath);
  expect(await statusWasShown(page)).toBe(true);

  const { sentBytes, doc } = await saveAndCapture(page, drawer.getByRole("button", { name: "Zapisz" }));
  expectSentUnderLimit(sentBytes);
  await expectStoredPortrait(page, doc);
});

test("zdjęcie upuszczone na pole zdjęć realizacji (wysyłanie wielu plików) też jest zmniejszane", async ({
  page,
}) => {
  await login(page);
  await page.goto(`${PANEL}/collections/realizacje/create`);
  await page.waitForLoadState("networkidle");
  await watchStatus(page);

  await dropFile(page, page.locator("#field-zdjecia .dropzone"), photoPath, "IMG_0001.jpeg");
  const drawer = page.locator(".drawer--is-open");
  expect(await statusWasShown(page)).toBe(true);
  await drawer.locator("#field-alt").fill(ALT);

  const { sentBytes, doc } = await saveAndCapture(page, drawer.getByRole("button", { name: "Zapisz" }));
  expectSentUnderLimit(sentBytes);
  await expectStoredPortrait(page, doc);
});

test("duży PNG z przezroczystością zostaje PNG z przezroczystością, ale mniejszy", async ({ page }) => {
  await login(page);
  await page.goto(`${PANEL}/collections/media/create`);
  await page.waitForLoadState("networkidle");
  await page.locator("#field-alt").fill(ALT);

  await chooseFile(page, page, pngPath, "grafika.png");
  const { sentBytes, doc } = await saveAndCapture(page, page.locator("#action-save"));
  expectSentUnderLimit(sentBytes);
  expect({ width: doc.width, height: doc.height }).toEqual({ width: 2400, height: 1800 });

  const stored = await (await page.request.get(doc.url)).body();
  expect((await sharp(stored).metadata()).hasAlpha).toBe(true);
  const alphaMean = async (left: number) => {
    const pixels = await sharp(stored)
      .extract({ left, top: 600, width: 400, height: 600 })
      .ensureAlpha()
      .raw()
      .toBuffer();
    let sum = 0;
    for (let i = 3; i < pixels.length; i += 4) sum += pixels[i]!;
    return sum / (pixels.length / 4);
  };
  expect(await alphaMean(200)).toBeGreaterThan(250);
  expect(await alphaMean(1800)).toBeLessThan(5);
});

test("punkt ostrości na telefonie 390 px: stuknięcie w zdjęcie go ustawia, a „Zapisz” zapisuje", async ({ page }) => {
  expect(page.viewportSize()?.width).toBe(390);
  await login(page);
  await page.goto(PANEL);
  const created = await page.request.post("/api/media", {
    headers: { Origin: new URL(page.url()).origin },
    multipart: {
      file: { name: "punkt.jpg", mimeType: "image/jpeg", buffer: await readFile(path.join(CMS_DIR, "tests/fixtures/ok.jpg")) },
      _payload: JSON.stringify({ alt: ALT }),
    },
  });
  expect(created.status(), await created.text()).toBe(201);
  const { doc } = (await created.json()) as { doc: { id: number; focalX: number; focalY: number } };
  expect([doc.focalX, doc.focalY]).toEqual([50, 50]);

  await page.goto(`${PANEL}/collections/media/${doc.id}`);
  await page.waitForLoadState("networkidle");
  const area = page.locator(".cp-pick-area");
  await area.scrollIntoViewIfNeeded();
  const box = (await area.locator("img").boundingBox())!;
  expect(box.width).toBeGreaterThan(250);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await page.touchscreen.tap(box.x + box.width * 0.25, box.y + box.height * 0.75);

  await expect(page.getByLabel("Od lewej (%)")).toHaveValue("25");
  await expect(page.getByLabel("Od góry (%)")).toHaveValue("75");
  await expect(area.locator(".cp-pick-mark")).toHaveAttribute("style", /left: 25%; top: 75%/);
  await expect(page.locator(".cp-img").first()).toHaveCSS("object-position", "25% 75%");

  await area.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowUp");
  await expect(page.getByLabel("Od lewej (%)")).toHaveValue("26");
  await expect(page.getByLabel("Od góry (%)")).toHaveValue("65");
  await page.getByLabel("Od lewej (%)").fill("30");
  await expect(area.locator(".cp-pick-mark")).toHaveAttribute("style", /left: 30%; top: 65%/);

  const saved = page.waitForResponse(
    (response) => response.request().method() === "PATCH" && new URL(response.url()).pathname === `/api/media/${doc.id}`,
  );
  await page.locator("#action-save").click();
  const res = await saved;
  expect(res.status()).toBe(200);
  const stored = (await (
    await page.request.get(`/api/media/${doc.id}?depth=0`, { headers: { Origin: new URL(page.url()).origin } })
  ).json()) as { focalX: number; focalY: number };
  expect([stored.focalX, stored.focalY]).toEqual([30, 65]);

  await page.reload();
  await page.waitForLoadState("networkidle");
  await expect(page.getByLabel("Od lewej (%)")).toHaveValue("30");
  await expect(page.getByLabel("Od góry (%)")).toHaveValue("65");
});
