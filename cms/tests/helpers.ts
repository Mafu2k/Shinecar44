import { getPayload, type Payload } from "payload";
import pg from "pg";

let cached: Promise<Payload> | undefined;

async function resetSchema(connectionString: string) {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query("DROP SCHEMA IF EXISTS public CASCADE");
    await client.query("DROP SCHEMA IF EXISTS drizzle CASCADE");
    await client.query("CREATE SCHEMA public");
  } finally {
    await client.end();
  }
}

export function getTestPayload(): Promise<Payload> {
  cached ??= (async () => {
    const uri = process.env.DATABASE_URI;
    if (!uri || !/_test(\?|$)/.test(uri)) {
      throw new Error("Testy wymagają bazy, której nazwa kończy się na _test.");
    }
    await resetSchema(uri);
    const { default: config } = await import("../src/payload.config");
    return getPayload({ config });
  })();
  return cached;
}
