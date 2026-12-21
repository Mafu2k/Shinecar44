import type { CollectionConfig } from "payload";
import { LOGIN_ATTEMPTS_SLUG } from "../security/login-rate-limit";

const nobody = () => false;

export const LoginAttempts: CollectionConfig = {
  slug: LOGIN_ATTEMPTS_SLUG,
  labels: { singular: "Próba logowania", plural: "Próby logowania" },
  admin: { hidden: true },
  access: {
    create: nobody,
    read: nobody,
    update: nobody,
    delete: nobody,
  },
  fields: [
    { name: "ip", type: "text", required: true, index: true },
    { name: "at", type: "date", required: true, index: true },
  ],
};
