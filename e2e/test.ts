import { test as base } from "@playwright/test";

export { expect, type Locator, type Page } from "@playwright/test";

export const test = base.extend({
  context: async ({ context }, provide) => {
    await context.route(/^https?:\/\/(?!localhost[:/]|127\.0\.0\.1[:/])/, (route) => route.abort());
    await provide(context);
  },
});
