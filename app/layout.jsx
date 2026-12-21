import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/italianno/latin-400.css";
import "../style.css";
import "../finish.css";
import "../product.css";
import "../cherry.css";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { BRAND_KEYWORDS, INSTA_URL, getSiteUrl } from "../lib/seo.js";

const kuromiVersion = createHash("sha256")
  .update(fs.readFileSync(path.join(process.cwd(), "public/kuromi.js")))
  .digest("hex")
  .slice(0, 12);

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  applicationName: "Cherry Closet",
  title: "Cherry Closet | Brechó Online Y2K",
  description:
    "Achadinhos únicos com vibe anos 2000, laços e estética coquette. Garimpos Y2K escolhidos a dedo pra montar looks fofos, exclusivos e cheios de charme.",
  keywords: BRAND_KEYWORDS,
  authors: [{ name: "Cherry Closet (@icherrycloset)", url: INSTA_URL }],
  creator: "@icherrycloset",
  publisher: "Cherry Closet",
  openGraph: {
    title: "Cherry Closet | Brechó Online Y2K",
    description:
      "Achadinhos únicos com vibe anos 2000, laços e estética coquette. Garimpos Y2K escolhidos a dedo pra montar looks fofos e exclusivos.",
    siteName: "Cherry Closet",
    locale: "pt_BR",
    images: ["/ig0.webp"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Cherry Closet | Brechó Online Y2K",
    description:
      "Achadinhos únicos com vibe anos 2000, laços e estética coquette. Garimpos Y2K escolhidos a dedo.",
    images: ["/ig0.webp"],
  },
  icons: {
    icon: { url: "/apple180.png", type: "image/png", sizes: "180x180" },
    apple: "/apple180.png",
  },
  appleWebApp: {
    title: "Cherry",
  },
  verification: {
    google: [
      "XHI69Ozf4ZXg_5mGx3lliS8lQlPdUnxPnG02V-BhZSw",
      "mZWCkOL8yas7j8RJo9pALF7HBsPfLEFJDQvTjtFRNxU",
    ],
  },
  other: {
    "page-type": "product",
    "site-kind": "other",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffe3f2",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" data-type="product" suppressHydrationWarning>
      <head>
        <script
          src={`/kuromi.js?v=${kuromiVersion}`}
          data-touch-size="40"
          data-gap="10"
          defer
        />
      </head>
      <body style={{ margin: 0 }} suppressHydrationWarning>
        <div id="root">{children}</div>
      </body>
    </html>
  );
}
