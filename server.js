import { handle } from "./backend/handler.js";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import { extname, resolve, sep } from "node:path";
const dir = process.env.DATA_DIR || "data";
fs.mkdirSync(dir + "/uploads", { recursive: true, mode: 0o700 });
const passFile = dir + "/senha.txt";
if (!process.env.ADMIN_PASSWORD && !fs.existsSync(passFile))
  fs.writeFileSync(passFile, randomBytes(18).toString("base64url") + "\n", {
    mode: 0o600,
  });
const password =
  process.env.ADMIN_PASSWORD || fs.readFileSync(passFile, "utf8").trim();
const store = process.env.DATABASE_URL
  ? undefined
  : (await import("./backend/sqlite.js")).sqlite(dir);
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript",
  css: "text/css",
  webp: "image/webp",
  woff2: "font/woff2",
  png: "image/png",
  jpg: "image/jpeg",
  webmanifest: "application/manifest+json",
  svg: "image/svg+xml",
};
const publicDir = resolve("dist");
const port = Number(process.env.PORT || 4173);
const server = createServer(async (req, res) => {
  const send = (v, status = 200, type = "application/json") => {
    res.writeHead(status, { "Content-Type": type });
    res.end(type === "application/json" ? JSON.stringify(v) : v);
  };
  res.setHeader("Cache-Control", "no-store");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    if (!path.startsWith("/api/") && !path.startsWith("/uploads/")) {
      const pathname = decodeURIComponent(path);
      let file = resolve(publicDir, "." + pathname);
      if (file !== publicDir && !file.startsWith(publicDir + sep))
        return send({}, 404);

      if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) {
        if (extname(pathname) || pathname.startsWith("/assets/"))
          return send({}, 404);
        file = resolve(
          publicDir,
          pathname === "/admin" || pathname === "/admin/"
            ? "admin.html"
            : "index.html",
        );
      }
      if (!fs.existsSync(file)) return send({}, 404);
      const extension = extname(file).slice(1);
      if (
        extension !== "html" &&
        (extension !== "js" || pathname.startsWith("/assets/"))
      )
        res.setHeader("Cache-Control", "public, max-age=86400");
      return send(
        fs.readFileSync(file),
        200,
        types[extension] || "application/octet-stream",
      );
    }
    const options = { headers: req.headers, method: req.method };
    if (req.method !== "GET" && req.method !== "HEAD") {
      const chunks = [];
      let size = 0;
      for await (const part of req) {
        size += part.length;
        if (size > 4000000) return send({ error: "Limite de 4 MB." }, 413);
        chunks.push(part);
      }
      options.body = Buffer.concat(chunks);
    }
    const response = await handle(
      new Request("http://" + req.headers.host + req.url, options),
      req.socket.remoteAddress,
      store,
      password,
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    send({ error: "Falha na requisição." }, 400);
  }
});
const dev = process.argv.includes("--dev");
const host = process.env.HOST || (dev ? "0.0.0.0" : "127.0.0.1");
const autoPort = dev && !process.env.PORT;
function listen(candidate) {
  function handleError(error) {
    if (autoPort && error.code === "EADDRINUSE" && candidate < port + 10) {
      console.warn(
        "Porta " + candidate + " ocupada. Tentando " + (candidate + 1) + "…",
      );
      listen(candidate + 1);
      return;
    }
    throw error;
  }
  server.once("error", handleError);
  server.listen(candidate, host);
}
server.once("listening", () => {
  console.log("Cherry Closet http://localhost:" + server.address().port);
});
listen(port);
