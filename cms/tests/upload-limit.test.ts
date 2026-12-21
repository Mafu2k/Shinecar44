import { describe, expect, it } from "vitest";
import { MAX_UPLOAD_BYTES, TOO_LARGE_MESSAGE } from "../src/collections/Media";
import { getTestPayload } from "./helpers";

describe("limit rozmiaru zdjęcia", () => {
  it("konfiguracja ma limit 4 MB i polski komunikat zamiast angielskiego", async () => {
    const payload = await getTestPayload();
    const upload = payload.config.upload;
    expect(upload.limits?.fileSize).toBe(MAX_UPLOAD_BYTES);
    expect(MAX_UPLOAD_BYTES).toBe(4_000_000);
    expect(upload.responseOnLimit).toBe(TOO_LARGE_MESSAGE);
    expect(upload.responseOnLimit).toMatch(/^Zdjęcie jest za duże \(maks\. 4 MB\)/);
  });

  it("parser multipart zwraca ten komunikat dla pliku ponad limit", async () => {
    const payload = await getTestPayload();
    const { processMultipartFormdata } = await import(
      "../node_modules/payload/dist/uploads/fetchAPI-multipart/index.js"
    );
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(MAX_UPLOAD_BYTES + 1000)], { type: "image/jpeg" }), "duze.jpg");
    const request = new Request("http://localhost/api/media", { method: "POST", body: form });
    await expect(processMultipartFormdata({ options: payload.config.upload, request })).rejects.toThrow(TOO_LARGE_MESSAGE);
  });
});
