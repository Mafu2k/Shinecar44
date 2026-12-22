import {
  APIError,
  ValidationError,
  type Access,
  type CollectionAfterLoginHook,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionBeforeOperationHook,
  type CollectionBeforeValidateHook,
  type CollectionConfig,
  type FieldAccess,
  type Where,
} from "payload";
import { API_KEY_ROLES, hasApiKeyRole, isOwner, type Role } from "../access";
import { checkLoginRateLimit, clientIp } from "../security/login-rate-limit";
import { validateStrongPassword } from "../security/password";
import { newDocLabel } from "../fields/admin-labels";
import { DATE_TIME_PICKER } from "../fields/date";

export const USERS_SLUG = "uzytkownicy";

const ownerField: FieldAccess = ({ req: { user } }) => user?.rola === "wlasciciel";

const selfOrOwner: Access = ({ req: { user }, id }) => {
  if (!user || user.rola === "podglad") return false;
  if (user.rola === "wlasciciel") return true;
  return id !== undefined && String(id) === String(user.id);
};

const updateSelfOrOwner: Access = (args) => (hasApiKeyRole(args.req.user) ? false : selfOrOwner(args));

function passwordError(message: string, req: Parameters<CollectionBeforeValidateHook>[0]["req"]) {
  return new ValidationError(
    { collection: USERS_SLUG, errors: [{ message, path: "password" }] },
    req.t,
  );
}

const validatePassword: CollectionBeforeValidateHook = ({ data, originalDoc, req }) => {
  const password: unknown = data?.password;
  if (typeof password !== "string") return data;
  const userInputs = [data?.email ?? originalDoc?.email, data?.imie ?? originalDoc?.imie].filter(
    (value): value is string => typeof value === "string" && value.length > 0,
  );
  const result = validateStrongPassword(password, userInputs);
  if (result !== true) throw passwordError(result, req);
  return data;
};

export const FIRST_OWNER_MESSAGE = "Pierwsze konto może założyć tylko osoba wskazana w konfiguracji.";

const normalizeEmail = (value: unknown) => (typeof value === "string" ? value.trim().toLowerCase() : "");

function mayRegisterFirst(email: unknown): boolean {
  const allowed = normalizeEmail(process.env.FIRST_OWNER_EMAIL);
  if (!allowed) return process.env.NODE_ENV !== "production";
  return normalizeEmail(email) === allowed;
}

const firstUserIsOwner: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== "create") return data;
  const { totalDocs } = await req.payload.count({
    collection: USERS_SLUG,
    overrideAccess: true,
    req,
  });
  if (totalDocs > 0) return data;
  if (req.payloadAPI !== "local" && !mayRegisterFirst(data?.email)) {
    throw new APIError(FIRST_OWNER_MESSAGE, 403, null, true);
  }
  return { ...data, rola: "wlasciciel" satisfies Role };
};

export const API_KEY_ROLE_MESSAGE = "Klucz API może mieć tylko konto strony albo podglądu.";

const isApiKeyRole = (role: unknown) => API_KEY_ROLES.some((allowed) => allowed === role);

const apiKeyOnlyForSite: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  const role: unknown = data?.rola ?? originalDoc?.rola;
  if (isApiKeyRole(role)) return data;
  const leavingApiKeyRole = isApiKeyRole(originalDoc?.rola);
  if (data?.enableAPIKey === true && !leavingApiKeyRole) {
    throw new ValidationError(
      { collection: USERS_SLUG, errors: [{ message: API_KEY_ROLE_MESSAGE, path: "enableAPIKey" }] },
      req.t,
    );
  }
  return { ...data, enableAPIKey: false, apiKey: null, apiKeyIndex: null };
};

const recordLastLogin: CollectionAfterLoginHook = async ({ req, user }) => {
  await req.payload.update({
    collection: USERS_SLUG,
    id: user.id,
    data: { ostatnieLogowanie: new Date().toISOString() },
    overrideAccess: true,
    req,
  });
};

export const LAST_OWNER_MESSAGE = "Musi zostać co najmniej jedno konto, które zarządza kontami. Najpierw nadaj tę rolę innej osobie.";

type Req = Parameters<CollectionBeforeChangeHook>[0]["req"];

function removesOwner(data: Record<string, unknown> | undefined): boolean {
  if (!data) return false;
  return (data.rola !== undefined && data.rola !== "wlasciciel") || Boolean(data.deletedAt);
}

async function countOwners(req: Req, where?: Where): Promise<number> {
  const owners: Where = { rola: { equals: "wlasciciel" satisfies Role } };
  const { totalDocs } = await req.payload.count({
    collection: USERS_SLUG,
    where: where ? { and: [where, owners] } : owners,
    overrideAccess: true,
    req,
  });
  return totalDocs;
}

async function guardBulkOwnerRemoval(
  operation: string,
  args: { id?: unknown; where?: Where; data?: Record<string, unknown> },
  req: Req,
) {
  const removing = operation === "delete" || (operation === "update" && removesOwner(args.data));
  if (!removing || args.id !== undefined || !args.where) return;
  const affected = await countOwners(req, args.where);
  if (affected > 0 && affected >= (await countOwners(req))) {
    throw new APIError(LAST_OWNER_MESSAGE, 400, null, true);
  }
}

const keepLastOwner: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "update" || originalDoc?.rola !== "wlasciciel" || !removesOwner(data)) return data;
  const others = await countOwners(req, { id: { not_equals: originalDoc.id } });
  if (others === 0) {
    throw new ValidationError(
      { collection: USERS_SLUG, errors: [{ message: LAST_OWNER_MESSAGE, path: "rola" }] },
      req.t,
    );
  }
  return data;
};

const keepLastOwnerOnDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const doc = await req.payload.findByID({ collection: USERS_SLUG, id, overrideAccess: true, req, depth: 0 });
  if (doc.rola !== "wlasciciel") return;
  if ((await countOwners(req, { id: { not_equals: id } })) === 0) {
    throw new APIError(LAST_OWNER_MESSAGE, 400, null, true);
  }
};

function searchesByApiKey(where: unknown): boolean {
  return JSON.stringify(where ?? {}).includes('"apiKeyIndex"');
}

const guardAuthOperations: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  if (operation === "read" && searchesByApiKey((args as { where?: unknown }).where)) {
    const { where } = args as { where: Where };
    return { ...args, where: { and: [where, { rola: { in: [...API_KEY_ROLES] } }] } };
  }
  await guardBulkOwnerRemoval(operation, args as Parameters<typeof guardBulkOwnerRemoval>[1], req);
  if (operation === "login") {
    await checkLoginRateLimit(req.payload, clientIp(req.headers), new Date());
  }
  if (operation === "forgotPassword") {
    throw new APIError("Hasła nie da się tu zresetować. Skontaktuj się z osobą, która założyła Ci konto.", 403, null, true);
  }
  if (operation === "resetPassword") {
    const password: unknown = args.data?.password;
    if (typeof password === "string") {
      const result = validateStrongPassword(password, []);
      if (result !== true) throw passwordError(result, req);
    }
  }
  return args;
};

export const Users: CollectionConfig = {
  slug: USERS_SLUG,
  labels: { singular: "Użytkownik", plural: "Użytkownicy" },
  typescript: { interface: "User" },
  admin: {
    useAsTitle: "email",
    components: { edit: { beforeDocumentControls: newDocLabel("Nowy użytkownik") } },
    defaultColumns: ["email", "imie", "rola", "ostatnieLogowanie"],
  },
  auth: {
    maxLoginAttempts: 5,
    lockTime: 900000,
    tokenExpiration: 28800,
    useAPIKey: true,
    cookies: {
      secure: process.env.NODE_ENV === "production",
      sameSite: "Lax",
    },
  },
  access: {
    admin: ({ req: { user } }) => Boolean(user) && !hasApiKeyRole(user),
    read: selfOrOwner,
    create: isOwner,
    update: updateSelfOrOwner,
    delete: isOwner,
    unlock: isOwner,
  },
  hooks: {
    beforeOperation: [guardAuthOperations],
    beforeValidate: [validatePassword],
    beforeChange: [firstUserIsOwner, apiKeyOnlyForSite, keepLastOwner],
    beforeDelete: [keepLastOwnerOnDelete],
    afterLogin: [recordLastLogin],
  },
  fields: [
    { name: "email", type: "email", access: { update: ownerField } },
    { name: "apiKey", type: "text", access: { update: ownerField } },
    {
      name: "imie",
      label: "Imię i nazwisko",
      type: "text",
      access: { update: ownerField },
    },
    {
      name: "rola",
      label: "Rola",
      type: "select",
      required: true,
      defaultValue: "redaktor",
      options: [
        { label: "Właściciel", value: "wlasciciel" },
        { label: "Redaktor", value: "redaktor" },
        { label: "Strona (tylko odczyt kluczem API)", value: "strona" },
        { label: "Podgląd (odczyt szkiców kluczem API)", value: "podglad" },
      ],
      access: { update: ownerField },
      admin: {
        description:
          "Właściciel zarządza kontami. Redaktor zmienia treści. Konto strony służy stronie do odczytu opublikowanych treści, a konto podglądu do pokazywania szkiców w podglądzie na żywo.",
      },
    },
    {
      name: "ostatnieLogowanie",
      label: "Ostatnie logowanie",
      type: "date",
      access: { create: () => false, update: () => false },
      admin: {
        readOnly: true,
        position: "sidebar",
        date: DATE_TIME_PICKER,
        description: "Zapisuje się samo przy każdym udanym zalogowaniu.",
      },
    },
  ],
};
