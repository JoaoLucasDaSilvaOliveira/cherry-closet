import { DatabaseSync, backup } from "node:sqlite";
import { mkdirSync, copyFileSync, renameSync } from "node:fs";
import { join, resolve } from "node:path";
const dir = process.env.DATA_DIR || "data";
const root = resolve(process.env.BACKUP_DIR || "backups");
const dest = join(root, new Date().toISOString().replaceAll(":", "-"));
const staging = dest + ".partial";
const db = new DatabaseSync(join(dir, "cherry.db"), { readOnly: true });
mkdirSync(root, { recursive: true, mode: 0o700 });
mkdirSync(staging, { mode: 0o700 });
mkdirSync(join(staging, "uploads"), { mode: 0o700 });
await backup(db, join(staging, "cherry.db"));
db.close();
const snapshot = new DatabaseSync(join(staging, "cherry.db"), {
  readOnly: true,
});
if (snapshot.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
  throw Error("Falha de integridade");
const shop = JSON.parse(
  snapshot.prepare("SELECT state FROM shop WHERE id=1").get().state,
);
snapshot.close();
// Upload URLs are immutable. Copy exactly the files referenced by this snapshot.
for (const file of new Set([
  ...shop.covers,
  ...shop.products.flatMap((p) => p.photos),
])) {
  if (file?.startsWith("/uploads/")) {
    if (!/^\/uploads\/[a-f0-9-]+\.webp$/.test(file))
      throw Error("Arquivo inválido");
    copyFileSync(join(dir, file), join(staging, file));
  }
}
renameSync(staging, dest);
console.log(dest);
