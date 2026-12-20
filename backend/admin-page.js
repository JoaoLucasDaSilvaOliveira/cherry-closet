import fs from "node:fs";
import { createHash } from "node:crypto";

const cursorVersion = createHash("sha256")
  .update(fs.readFileSync("dist/kuromi.js"))
  .digest("hex")
  .slice(0, 12);
const index = fs
  .readFileSync("dist/index.html", "utf8")
  .replace('src="/kuromi.js"', 'src="/kuromi.js?v=' + cursorVersion + '"');
fs.writeFileSync("dist/index.html", index);
fs.writeFileSync(
  "dist/admin.html",
  index.replace(
    "<head>",
    '<head><link rel="manifest" href="/painel.webmanifest"><meta name="apple-mobile-web-app-capable" content="yes">',
  ),
);
