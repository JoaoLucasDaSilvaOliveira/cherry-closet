import SpaShell from "./_components/spa-shell.jsx";
import JsonLd from "./_components/json-ld.jsx";
import { readPublicCatalog, searchPublicCatalog } from "../backend/catalog.js";
import { buildMetadata, homeJsonLd } from "../lib/seo.js";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp?.q === "string" ? sp.q.trim() : "";
  if (q) {
    return buildMetadata({
      title: `Busca por "${q}" | Cherry Closet`,
      description: `Resultados da busca por ${q} no brechó online Cherry Closet.`,
      path: `/?q=${encodeURIComponent(q)}`,
      noindex: true,
    });
  }
  const shop = await readPublicCatalog();
  return buildMetadata({
    title: "Cherry Closet | Brechó Online Y2K",
    description:
      "Achadinhos únicos com vibe anos 2000, laços e estética coquette. Garimpos Y2K escolhidos a dedo pra montar looks fofos, exclusivos e cheios de charme.",
    path: "/",
    image: shop.covers?.[0] || "/ig0.webp",
  });
}

export default async function Page({ searchParams }) {
  const sp = await searchParams;
  const q = typeof sp?.q === "string" ? sp.q : "";
  const [initialData, initialHits] = await Promise.all([
    readPublicCatalog(),
    q.trim() ? searchPublicCatalog(q) : Promise.resolve(null),
  ]);
  return (
    <>
      <JsonLd data={homeJsonLd(initialData)} />
      <SpaShell
        route=""
        initialData={initialData}
        initialQuery={q}
        initialHits={initialHits}
      />
    </>
  );
}
