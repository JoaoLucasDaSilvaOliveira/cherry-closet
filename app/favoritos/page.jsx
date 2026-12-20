import SpaShell from "../_components/spa-shell.jsx";
import { readPublicCatalog } from "../../backend/catalog.js";
import { buildMetadata } from "../../lib/seo.js";

export const dynamic = "force-dynamic";

export const metadata = buildMetadata({
  title: "Favoritos • Cherry Closet",
  description: "Suas peças favoritas salvas no brechó online Cherry Closet.",
  path: "/favoritos",
  noindex: true,
});

export default async function FavoritosPage() {
  const initialData = await readPublicCatalog();
  return <SpaShell route="favoritos" initialData={initialData} />;
}
