import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { indexCatalog } from "../search.js";
import { catalog, initial } from "../shop.js";
export function sqlite(dir) {
  fs.mkdirSync(dir + "/uploads", { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(dir + "/cherry.db");
  db.exec(
    "PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS shop(id INTEGER PRIMARY KEY,state TEXT)",
  );
  db.prepare("INSERT OR IGNORE INTO shop(id,state) VALUES(1,?)").run(
    JSON.stringify(initial),
  );
  const index = indexCatalog(db);
  const read = () =>
    JSON.parse(db.prepare("select state from shop where id=1").get().state);
  const sessions = new Map(),
    attempts = new Map();
  return {
    read,
    save: (s, v) =>
      db
        .prepare(
          "UPDATE shop SET state=? WHERE id=1 AND json_extract(state,'$.version')=?",
        )
        .run(JSON.stringify(s), v).changes === 1,
    put: (key, data) => fs.promises.writeFile(dir + key, data),
    get: (key) =>
      fs.existsSync(dir + key) ? fs.promises.readFile(dir + key) : null,
    search: (q, admin) => {
      const allowed = new Set(
        (admin ? read() : catalog(read())).products.map((p) => p.id),
      );
      return index(q).filter((id) => allowed.has(id));
    },
    valid: (key) => sessions.get(key) > Date.now(),
    login: (key) => sessions.set(key, Date.now() + 86400000),
    logout: (key) => sessions.delete(key),
    attempt: (ip) => {
      const cur = attempts.get(ip);
      const hit =
        cur?.until > Date.now() ? cur : { until: Date.now() + 300000, n: 0 };
      attempts.set(ip, hit);
      return ++hit.n <= 10;
    },
    clear: (ip) => attempts.delete(ip),
  };
}
