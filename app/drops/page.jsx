import SpaShell from "../_components/spa-shell.jsx";
import JsonLd from "../_components/json-ld.jsx";
import { readPublicCatalog } from "../../backend/catalog.js";
import { buildMetadata, collectionPageJsonLd } from "../../lib/seo.js";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Drops e promoções • Cherry Closet",
  description:
    "Confira os próximos drops exclusivos e as promoções ativas do brechó online Cherry Closet (@icherrycloset).",
  path: "/drops",
});

export default async function DropsPage() {
  const initialData = await readPublicCatalog();
  const dropProducts = initialData.products.filter(
    (p) => !p.sold && p.event,
  );
  return (
    <>
      <JsonLd
        data={collectionPageJsonLd({
          path: "/drops",
          name: "Drops e promoções",
          description: metadata.description,
          products: dropProducts,
          shop: initialData,
        })}
      />
      <SpaShell route="drops" initialData={initialData} />
    </>
  );
}
