import fs from "node:fs";
fs.writeFileSync(
  "dist/admin.html",
  fs
    .readFileSync("dist/index.html", "utf8")
    .replace(
      "<head>",
      '<head><link rel="manifest" href="/painel.webmanifest"><meta name="apple-mobile-web-app-capable" content="yes">',
    ),
);
