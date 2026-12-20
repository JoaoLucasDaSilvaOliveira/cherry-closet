import SpaShell from "../_components/spa-shell.jsx";
import JsonLd from "../_components/json-ld.jsx";
import { readPublicCatalog } from "../../backend/catalog.js";
import { buildMetadata, collectionPageJsonLd } from "../../lib/seo.js";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Peças vendidas • Cherry Closet",
  description:
    "Galeria de achadinhos e peças únicas já vendidas no brechó online Cherry Closet (@icherrycloset).",
  path: "/vendidas",
});

export default async function VendidasPage() {
  const initialData = await readPublicCatalog();
  const sold = initialData.products.filter((p) => p.sold);
  return (
    <>
      <JsonLd
        data={collectionPageJsonLd({
          path: "/vendidas",
          name: "Peças vendidas",
          description: metadata.description,
          products: sold,
          shop: initialData,
        })}
      />
      <SpaShell route="vendidas" initialData={initialData} />
    </>
  );
}
