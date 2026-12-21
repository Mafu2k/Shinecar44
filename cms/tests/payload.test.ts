import { describe, expect, it } from "vitest";
import { getTestPayload } from "./helpers";

describe("getTestPayload", () => {
  it("uruchamia Payload na bazie testowej", async () => {
    const payload = await getTestPayload();
    expect(payload.config.routes.admin).toBe("/studio-lokalny");
    expect(payload.db.pool).toBeDefined();
  });
});
