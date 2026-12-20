import SpaShell from "../_components/spa-shell.jsx";
import JsonLd from "../_components/json-ld.jsx";
import { readPublicCatalog } from "../../backend/catalog.js";
import { buildMetadata, collectionPageJsonLd } from "../../lib/seo.js";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Garimpo rápido • Cherry Closet",
  description:
    "Explore as peças disponíveis do brechó online Cherry Closet de forma rápida e salve suas favoritas.",
  path: "/descobrir",
});

export default async function DescobrirPage() {
  const initialData = await readPublicCatalog();
  const available = initialData.products.filter((p) => !p.sold && !p.reserved);
  return (
    <>
      <JsonLd
        data={collectionPageJsonLd({
          path: "/descobrir",
          name: "Garimpo rápido",
          description: metadata.description,
          products: available,
          shop: initialData,
        })}
      />
      <SpaShell route="descobrir" initialData={initialData} />
    </>
  );
}
