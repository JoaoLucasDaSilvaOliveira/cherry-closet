import SpaShell from "../../_components/spa-shell.jsx";
import JsonLd from "../../_components/json-ld.jsx";
import { readPublicCatalog } from "../../../backend/catalog.js";
import { buildMetadata, eventPageJsonLd } from "../../../lib/seo.js";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const shop = await readPublicCatalog();
  const event = shop.events.find((e) => e.id === id);
  if (!event) {
    return buildMetadata({
      title: "Campanha indisponível • Cherry Closet",
      description: "Esta campanha não está ativa na Cherry Closet.",
      path: `/evento/${id}`,
      noindex: true,
    });
  }
  const cover =
    shop.products.find((p) => p.event === event.id)?.photos?.[0] ||
    shop.covers?.[0] ||
    "/ig0.webp";
  return buildMetadata({
    title: `${event.name} • ${event.type} • Cherry Closet`,
    description:
      event.note ||
      `${event.type} ${event.name} no brechó online Cherry Closet (@icherrycloset). Peças únicas por tempo limitado.`,
    path: `/evento/${id}`,
    image: cover,
  });
}

export default async function EventoPage({ params }) {
  const { id } = await params;
  const initialData = await readPublicCatalog();
  const event = initialData.events.find((e) => e.id === id);
  return (
    <>
      <JsonLd
        data={
          event
            ? eventPageJsonLd(event, initialData.products, initialData)
            : null
        }
      />
      <SpaShell route="evento" id={id} initialData={initialData} />
    </>
  );
}
