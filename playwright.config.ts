import { defineConfig, devices } from "@playwright/test";
import { CMS_FIXTURE_KEY, CMS_FIXTURE_PORT, CMS_FIXTURE_URL, CMS_SNAPSHOT_URL, REVALIDATE_SECRET } from "./e2e/env";

const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: "list",
  use: { baseURL },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, testIgnore: /migawka\.spec\.ts$/ },
    { name: "migawka", use: { ...devices["Desktop Chrome"] }, testMatch: /migawka\.spec\.ts$/, dependencies: ["chromium"] },
  ],
  webServer: [
    {
      command: "node e2e/cms-fixture.mjs",
      url: `${CMS_FIXTURE_URL}/__fixture`,
      reuseExistingServer: false,
      stdout: "ignore",
      stderr: "pipe",
      env: { PORT: String(CMS_FIXTURE_PORT), CMS_API_KEY: CMS_FIXTURE_KEY, PASKI_NA_STARCIE: "brak" },
    },
    {
      command: `npm run build && npm start -- --port ${PORT}`,
      url: baseURL,
      timeout: 300_000,
      reuseExistingServer: false,
      stdout: "ignore",
      stderr: "pipe",
      env: { CMS_URL: CMS_FIXTURE_URL, CMS_API_KEY: CMS_FIXTURE_KEY, CMS_SNAPSHOT_URL, REVALIDATE_SECRET },
    },
  ],
});
