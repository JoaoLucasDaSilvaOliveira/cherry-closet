import SpaShell from "../_components/spa-shell.jsx";
import JsonLd from "../_components/json-ld.jsx";
import { readPublicCatalog } from "../../backend/catalog.js";
import { buildMetadata, bioPageJsonLd } from "../../lib/seo.js";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Links | Cherry Closet",
  description:
    "Atalhos oficiais da Cherry Closet: catálogo de achadinhos Y2K e coquette, próximos drops, garimpo rápido e Instagram.",
  path: "/bio",
});

export default async function BioPage() {
  const initialData = await readPublicCatalog();
  return (
    <>
      <JsonLd data={bioPageJsonLd(initialData)} />
      <SpaShell route="bio" initialData={initialData} />
    </>
  );
}
