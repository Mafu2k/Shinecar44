import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    env: {
      NODE_ENV: "test",
      DATABASE_URI:
        process.env.TEST_DATABASE_URI ??
        "postgres://shinecar:shinecar@localhost:5432/shinecar_test",
      PAYLOAD_SECRET: "test-secret-test-secret-test-secret-0123",
      PANEL_PATH: "/studio-lokalny",
      PANEL_URL: "http://localhost:3100",
      SITE_URL: "http://localhost:3000",
      REVALIDATE_SECRET: "test-revalidate-secret",
      CRON_SECRET: "test-cron-secret",
      BACKUP_KEY: Buffer.alloc(32, 7).toString("base64"),
      BLOB_READ_WRITE_TOKEN: "",
      TOTP_DISABLED: "1",
    },
    fileParallelism: false,
    server: { deps: { inline: ["payload-totp"] } },
    testTimeout: 60_000,
    hookTimeout: 60_000,
  },
});
