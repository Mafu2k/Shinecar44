import type { CollectionBeforeOperationHook } from "payload";

export const forcePublishedForSite: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation === "read" && req.user?.rola === "strona") {
    return { ...args, draft: false };
  }
  return args;
};
