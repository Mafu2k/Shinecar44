import { handleEndpoints, type Payload } from "payload";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { FIRST_OWNER_MESSAGE } from "../src/collections/Users";
import { getTestPayload } from "./helpers";

const PASSWORD = "Kr0kodyl-na-felgach!";
const OWNER_EMAIL = "wlasciciel@shinecar44.pl";

describe("pierwsze konto tylko dla właściciela z konfiguracji", () => {
  let payload: Payload;

  const register = (body: Record<string, unknown>) =>
    handleEndpoints({
      config: payload.config,
      request: new Request("http://localhost:3100/api/uzytkownicy/first-register", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.7" },
        body: JSON.stringify(body),
      }),
    });
  const count = async () => (await payload.count({ collection: "uzytkownicy" })).totalDocs;

  beforeAll(async () => {
    payload = await getTestPayload();
    vi.spyOn(payload.logger, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("odmawia innemu adresowi e-mail", async () => {
    vi.stubEnv("FIRST_OWNER_EMAIL", OWNER_EMAIL);
    const response = await register({ email: "ktos@example.com", password: PASSWORD, rola: "wlasciciel" });
    expect(response.status).toBe(403);
    expect(JSON.stringify(await response.json())).toContain(FIRST_OWNER_MESSAGE);
    expect(await count()).toBe(0);
  });

  it("w produkcji bez FIRST_OWNER_EMAIL odmawia każdemu", async () => {
    vi.stubEnv("FIRST_OWNER_EMAIL", "");
    vi.stubEnv("NODE_ENV", "production");
    const response = await register({ email: OWNER_EMAIL, password: PASSWORD });
    expect(response.status).toBe(403);
    expect(JSON.stringify(await response.json())).toContain(FIRST_OWNER_MESSAGE);
    expect(await count()).toBe(0);
  });

  it("zakłada konto właściciela dla adresu z konfiguracji (bez względu na wielkość liter i spacje)", async () => {
    vi.stubEnv("FIRST_OWNER_EMAIL", `  ${OWNER_EMAIL.toUpperCase()} `);
    const response = await register({ email: "Wlasciciel@ShineCar44.pl", password: PASSWORD, rola: "redaktor" });
    expect(response.status).toBe(200);
    const { docs } = await payload.find({ collection: "uzytkownicy" });
    expect(docs).toHaveLength(1);
    expect(docs[0]?.email).toBe(OWNER_EMAIL);
    expect(docs[0]?.rola).toBe("wlasciciel");
  });

  it("gdy konto już istnieje, nikt więcej się nie zarejestruje", async () => {
    vi.stubEnv("FIRST_OWNER_EMAIL", OWNER_EMAIL);
    const response = await register({ email: OWNER_EMAIL, password: PASSWORD });
    expect(response.status).toBe(403);
    expect(await count()).toBe(1);
  });
});
