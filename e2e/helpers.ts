import { createHmac } from "node:crypto";
import { REVALIDATE_SECRET } from "./env";
import { expect, type Page } from "./test";

export function serverMain(html: string): string {
  const start = html.indexOf('<main id="tresc">');
  const end = html.indexOf("</main>", start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  return html.slice(start, end);
}

export function htmlHeadings(html: string): string[] {
  return [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map((m) =>
    m[1]!.replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim(),
  );
}

export function collectRenderErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() !== "error" && message.type() !== "warning") return;
    if (/hydrat|recoverable|did not match|resumable|switched to client rendering|Minified React error/i.test(message.text())) {
      errors.push(message.text());
    }
  });
  return errors;
}

export const sectionHeadings = (page: Page) =>
  page.locator("main h2").evaluateAll((nodes) => nodes.map((n) => (n.textContent ?? "").trim()));

export async function revalidateTags(page: Page, tags: string[]) {
  const body = JSON.stringify({ tags });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", REVALIDATE_SECRET).update(`${timestamp}.${body}`).digest("hex");
  const res = await page.request.post("/api/odswiez", {
    data: body,
    headers: { "content-type": "application/json", "x-shine-timestamp": timestamp, "x-shine-signature": signature },
  });
  expect(res.status()).toBe(200);
}
