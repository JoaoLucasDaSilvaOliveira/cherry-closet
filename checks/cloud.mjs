import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { GET as apiGet, POST as apiPost } from "../app/api/[action]/route.js";
import { GET as uploadGet } from "../app/uploads/[file]/route.js";
const apiRoute = (req) => (req.method === "POST" ? apiPost(req) : apiGet(req));
process.env.ADMIN_PASSWORD = randomUUID();
let cookie = "";
async function request(path, body, platform = apiRoute) {
  const req = new Request("https://example.org" + path, {
    method: body ? "POST" : "GET",
    body: Buffer.isBuffer(body) ? body : JSON.stringify(body),
    headers: { "x-cherry": "1", cookie, origin: "https://example.org" },
  });
  return platform(req);
}
const login = await request("/api/login", {
  password: process.env.ADMIN_PASSWORD,
});
assert.equal(login.status, 200);
cookie = login.headers.get("set-cookie").split(";")[0];
const admin = await request("/api/admin", undefined, apiRoute);
assert.equal(admin.status, 200);
const state = await admin.json();
const save = await request("/api/save", state);
assert.equal(save.status, 200);
assert.equal((await request("/api/save", state)).status, 409);
const upload = await request("/api/upload", readFileSync("public/ig2.webp"));
assert.equal(upload.status, 200);
const { url } = await upload.json();
const a = await request(url, undefined, uploadGet);
const b = await request("/api/photo?file=" + url.split("/").pop());
assert.equal(a.status, 200);
assert.equal(b.status, 200);
assert.deepEqual(
  Buffer.from(await a.arrayBuffer()),
  Buffer.from(await b.arrayBuffer()),
);
assert.equal((await request("/api/logout", {})).status, 200);
assert.equal((await request("/api/admin")).status, 401);
console.log(
  "OK • sessão, edição, conflito, upload, leitura pelos dois adaptadores, logout",
);
