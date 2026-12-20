import SpaShell from "../_components/spa-shell.jsx";
import JsonLd from "../_components/json-ld.jsx";
import { readPublicCatalog } from "../../backend/catalog.js";
import { buildMetadata, bioPageJsonLd } from "../../lib/seo.js";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Links da bio • Cherry Closet",
  description:
    "Todos os links e atalhos oficiais da @icherrycloset: catálogo completo, drops, garimpo rápido, Instagram e plataformas de compra.",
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
