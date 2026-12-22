import type { CollectionBeforeOperationHook, GlobalBeforeReadHook } from "payload";

export const forcePublishedForSite: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation === "read" && req.user?.rola === "strona") {
    return { ...args, draft: false };
  }
  return args;
};

export const publishedGlobalForSite: GlobalBeforeReadHook = ({ doc, req }) => {
  if (req.user?.rola === "strona" && doc?._status !== "published") return { globalType: doc?.globalType };
  return doc;
};
