import sharp from "sharp";
import { writeFileSync } from "node:fs";

const dir = new URL("../tests/fixtures/", import.meta.url);
const raw = Buffer.alloc(1600 * 1200 * 3);
for (let y = 0; y < 1200; y++)
  for (let x = 0; x < 1600; x++) {
    const i = (y * 1600 + x) * 3;
    raw[i] = (x / 1600) * 255;
    raw[i + 1] = (y / 1200) * 255;
    raw[i + 2] = ((x + y) % 64) * 4;
  }
const base = sharp(raw, { raw: { width: 1600, height: 1200, channels: 3 } });
const jpg = await base
  .clone()
  .withExif({
    IFD0: { Make: "TestPhone", Model: "T1" },
    IFD3: {
      GPSLatitudeRef: "N",
      GPSLatitude: "53/1 25/1 0/1",
      GPSLongitudeRef: "E",
      GPSLongitude: "14/1 33/1 0/1",
    },
  })
  .jpeg({ quality: 40 })
  .toBuffer();
writeFileSync(new URL("ok.jpg", dir), jpg);
writeFileSync(new URL("ok.png", dir), await base.clone().resize(240, 180).png().toBuffer());
writeFileSync(
  new URL("udaje.png", dir),
  '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>',
);
writeFileSync(new URL("tekst.jpg", dir), "To jest zwykły plik tekstowy, nie zdjęcie.\n");
