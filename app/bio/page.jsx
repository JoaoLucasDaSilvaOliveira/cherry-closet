import SpaShell from "../_components/spa-shell.jsx";
import JsonLd from "../_components/json-ld.jsx";
import { readPublicCatalog } from "../../backend/catalog.js";
import { buildMetadata, bioPageJsonLd } from "../../lib/seo.js";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Cherry Closet (@icherrycloset) • Links oficiais e Instagram",
  description:
    "Todos os links oficiais da Cherry Closet (CherryCloset / brechó Cherry / @icherrycloset): catálogo completo, drops, garimpo rápido, Instagram oficial e plataformas de compra.",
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
