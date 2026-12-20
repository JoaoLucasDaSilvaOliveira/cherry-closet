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

const kuromiVersion = createHash("sha256")
  .update(fs.readFileSync(path.join(process.cwd(), "public/kuromi.js")))
  .digest("hex")
  .slice(0, 12);

export const metadata = {
  title: "Cherry Closet • Brechó online",
  description:
    "Brechó Cherry Closet. Veja as peças disponíveis, os próximos drops e as promoções.",
  openGraph: {
    title: "Cherry Closet • Brechó online",
    description: "Garimpos, drops e promoções da @icherrycloset.",
    images: ["/ig0.webp"],
    type: "website",
  },
  icons: {
    icon: "/cherry.svg",
    apple: "/apple180.png",
  },
  appleWebApp: {
    title: "Cherry",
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
    <html
      lang="pt-BR"
      data-type="product"
      aria-busy="true"
      suppressHydrationWarning
    >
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
