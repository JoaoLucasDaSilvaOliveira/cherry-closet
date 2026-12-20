import SpaShell from "../../_components/spa-shell.jsx";
import JsonLd from "../../_components/json-ld.jsx";
import { readPublicCatalog } from "../../../backend/catalog.js";
import { buildMetadata, formatBRL, productPageJsonLd } from "../../../lib/seo.js";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const shop = await readPublicCatalog();
  const product = shop.products.find((p) => p.id === id);
  if (!product) {
    return buildMetadata({
      title: "Peça indisponível • Cherry Closet",
      description: "Esta peça não está mais disponível na Cherry Closet.",
      path: `/peca/${id}`,
      noindex: true,
    });
  }
  const priceText = formatBRL(product.final ?? product.price);
  const status = product.sold
    ? "Vendida"
    : product.reserved
      ? "Reservada"
      : "Disponível";
  const desc = [
    `${product.name} — ${priceText} (${status}).`,
    `${product.category}, tamanho ${product.size}, cor ${product.color}, ${product.condition}.`,
    product.notes || "Peça única do brechó online Cherry Closet (@icherrycloset).",
  ]
    .filter(Boolean)
    .join(" ");
  return buildMetadata({
    title: `${product.name} • Cherry Closet`,
    description: desc,
    path: `/peca/${id}`,
    image: product.photos?.[0] || "/ig0.webp",
    type: "website",
    keywords: [product.name, product.category, product.color],
  });
}

export default async function PecaPage({ params }) {
  const { id } = await params;
  const initialData = await readPublicCatalog();
  const product = initialData.products.find((p) => p.id === id);
  return (
    <>
      <JsonLd
        data={product ? productPageJsonLd(product, initialData) : null}
      />
      <SpaShell route="peca" id={id} initialData={initialData} />
    </>
  );
}
