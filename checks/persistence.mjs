import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
const dir = mkdtempSync(join(tmpdir(), "cherry-restore-"));
const env = {
  ...process.env,
  PORT: "4186",
  HOST: "127.0.0.1",
  ADMIN_PASSWORD: randomUUID(),
  DATA_DIR: join(dir, "live"),
  BACKUP_DIR: join(dir, "backup"),
};
const origin = "http://127.0.0.1:4186";
if (!existsSync(".next/BUILD_ID")) {
  execFileSync(
    process.execPath,
    ["./node_modules/next/dist/bin/next", "build"],
    { stdio: "inherit" },
  );
}
async function waitReady(server, url) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw Error("Servidor de teste indisponível");
    }
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw Error("Servidor de teste indisponível");
}
async function session(data, check) {
  const server = spawn(
    process.execPath,
    ["./node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "4186"],
    {
      env: { ...env, DATA_DIR: data, DATABASE_URL: "" },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  try {
    await waitReady(server, origin + "/api/shop");
    let cookie = "";
    const post = (path, body) =>
      fetch(origin + "/api/" + path, {
        method: "POST",
        headers: { "x-cherry": "1", cookie },
        body: Buffer.isBuffer(body) ? body : JSON.stringify(body),
      });
    const login = await post("login", { password: env.ADMIN_PASSWORD });
    assert.equal(login.status, 200);
    cookie = login.headers.get("set-cookie").split(";")[0];
    await check(await login.json(), post);
  } finally {
    if (server.exitCode === null) {
      server.kill();
      await once(server, "exit");
    }
  }
}
let photo, snapshot, bytes;
try {
  await session(env.DATA_DIR, async (s, post) => {
    photo = (
      await (await post("upload", readFileSync("public/ig0.webp"))).json()
    ).url;
    assert.ok(photo);
    bytes = Buffer.from(await (await fetch(origin + photo)).arrayBuffer());
    assert.ok(bytes.length > 1000);
    s.products[0].photos = [photo];
    s.products[0].name = "Teste de persistência";
    assert.equal((await post("save", s)).status, 200);
    assert.equal((await post("save", s)).status, 409);
    const search = async (term) =>
      (
        await fetch(origin + "/api/search?q=" + encodeURIComponent(term))
      ).json();
    assert.deepEqual(await search("persistencia teste"), [s.products[0].id]);
    assert.deepEqual(await search("corac blusa"), ["cherry-1"]);
    assert.deepEqual(await search('*) " !'), []);
    snapshot = execFileSync(process.execPath, ["backup.js"], {
      env,
      encoding: "utf8",
    }).trim();
    assert(!existsSync(join(snapshot, "senha.txt")));
  });
  for (const data of [env.DATA_DIR, snapshot])
    await session(data, async (s) => {
      assert.equal(s.products[0].name, "Teste de persistência");
      assert.equal(s.products[0].photos[0], photo);
      assert.deepEqual(
        Buffer.from(await (await fetch(origin + photo)).arrayBuffer()),
        bytes,
      );
    });
  console.log(
    "OK • reinício, conflito de edição e restauração do banco e da foto",
  );
} finally {
  rmSync(dir, { recursive: true, force: true });
}
