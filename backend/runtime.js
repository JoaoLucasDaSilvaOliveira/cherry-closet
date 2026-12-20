import { randomBytes } from "node:crypto";
import fs from "node:fs";
import { handle } from "./handler.js";

const sqliteCache = (globalThis.__cherrySqlite ??= new Map());

export async function resolveRuntime() {
  if (process.env.DATABASE_URL) {
    return {
      store: undefined,
      password: process.env.ADMIN_PASSWORD,
    };
  }
  const dir = process.env.DATA_DIR || "data";
  fs.mkdirSync(dir + "/uploads", { recursive: true, mode: 0o700 });
  const passFile = dir + "/senha.txt";
  if (!process.env.ADMIN_PASSWORD && !fs.existsSync(passFile)) {
    fs.writeFileSync(passFile, randomBytes(18).toString("base64url") + "\n", {
      mode: 0o600,
    });
  }
  const password =
    process.env.ADMIN_PASSWORD || fs.readFileSync(passFile, "utf8").trim();
  let store = sqliteCache.get(dir);
  if (!store) {
    const { sqlite } = await import("./sqlite.js");
    store = sqlite(dir);
    sqliteCache.set(dir, store);
  }
  return { store, password };
}

export async function handleRequest(request) {
  const { store, password } = await resolveRuntime();
  const ip =
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1";
  return handle(request, ip, store, password);
}
