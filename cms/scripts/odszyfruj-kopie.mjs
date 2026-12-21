import { readFileSync, writeFileSync } from "node:fs";
import { decryptBackup } from "../src/lib/backup.ts";

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error("Użycie: npm run kopia:odszyfruj -- <plik zaszyfrowany> <plik wyjściowy .json>");
  process.exit(2);
}
const key = process.env.BACKUP_KEY;
if (!key) {
  console.error("Brak zmiennej BACKUP_KEY. Ustaw ją w środowisku albo w pliku cms/.env.");
  process.exit(2);
}
try {
  const json = decryptBackup(readFileSync(input), key);
  JSON.parse(json);
  writeFileSync(output, json, { mode: 0o600 });
  console.log(`Zapisano ${output} (${Buffer.byteLength(json)} bajtów).`);
} catch (error) {
  const reason = error instanceof Error ? error.message : "nieznany błąd";
  console.error(`Nie udało się odszyfrować: ${reason}. Sprawdź BACKUP_KEY i czy plik nie jest uszkodzony.`);
  process.exit(1);
}
