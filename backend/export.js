import { connect } from "./neon.js";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, writeFileSync, renameSync } from "node:fs";
import { resolve, join } from "node:path";
const db = connect();
const state = await db.read();
const dest = resolve(
  process.env.BACKUP_DIR || "backups",
  "neon-" + new Date().toISOString().replaceAll(":", "-"),
);
const staging = dest + ".partial";
mkdirSync(join(staging, "uploads"), { recursive: true, mode: 0o700 });
const snapshot = new DatabaseSync(join(staging, "cherry.db"));
snapshot.exec("CREATE TABLE shop(id INTEGER PRIMARY KEY,state TEXT)");
snapshot.prepare("insert into shop values (1,?)").run(JSON.stringify(state));
snapshot.close();
for (const path of new Set([
  ...state.covers,
  ...state.products.flatMap((p) => p.photos),
])) {
  if (/^\/uploads\/[a-f0-9-]+\.webp$/.test(path))
    writeFileSync(join(staging, path), await db.get(path), { mode: 0o600 });
}
renameSync(staging, dest);
console.log(dest);
