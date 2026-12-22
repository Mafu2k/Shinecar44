import { getPayload } from "payload";
import config from "../src/payload.config";
import { LOGIN_ATTEMPTS_SLUG } from "../src/security/login-rate-limit";
import { MEDIA_SLUG } from "../src/collections/Media";
import { LAST_OWNER_MESSAGE, USERS_SLUG } from "../src/collections/Users";

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Brak zmiennej ${name}.`);
  return value;
}

const payload = await getPayload({ config });
try {
  const action = env("E2E_AKCJA");
  const email = env("E2E_EMAIL");
  if (action === "utworz") {
    await payload.create({
      collection: USERS_SLUG,
      data: { email, password: env("E2E_HASLO"), rola: process.env.E2E_ROLA === "wlasciciel" ? "wlasciciel" : "redaktor", imie: "Test e2e" },
      overrideAccess: true,
    });
  } else if (action === "usun") {
    const alt = process.env.E2E_ALT;
    if (alt) {
      await payload.delete({
        collection: MEDIA_SLUG,
        where: { alt: { equals: alt } },
        overrideAccess: true,
        trash: true,
      });
    }
    const users = await payload.find({
      collection: USERS_SLUG,
      where: { email: { equals: email } },
      overrideAccess: true,
      depth: 0,
    });
    for (const user of users.docs) {
      await payload.delete({
        collection: "payload-preferences",
        where: { "user.value": { equals: user.id } },
        overrideAccess: true,
      });
      try {
        await payload.delete({ collection: USERS_SLUG, id: user.id, overrideAccess: true });
      } catch (error) {
        if (!(error instanceof Error) || error.message !== LAST_OWNER_MESSAGE) throw error;
        await payload.db.deleteMany({ collection: USERS_SLUG, where: { id: { equals: user.id } } });
      }
    }
    const since = process.env.E2E_OD;
    if (since) {
      await payload.db.deleteMany({
        collection: LOGIN_ATTEMPTS_SLUG,
        where: { at: { greater_than_equal: since } },
      });
    }
  } else {
    throw new Error(`Nieznana akcja ${action}.`);
  }
} finally {
  await payload.destroy();
}
