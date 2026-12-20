import { readPublicCatalog } from "../../backend/catalog.js";
import {
  BRAND_ALIASES,
  INSTA_URL,
  STORE_FAQS,
  WHATSAPP_GROUP_URL,
  absoluteUrl,
  formatBRL,
  getSiteUrl,
} from "../../lib/seo.js";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const shop = await readPublicCatalog();
  const siteUrl = getSiteUrl();
  const available = (shop.products || []).filter((p) => !p.sold);
  const events = shop.events || [];

  const lines = [
    "# Cherry Closet",
    "",
    `> ${shop.about || "Brechó online brasileiro de peças únicas curadas a dedo pela @icherrycloset."}`,
    "",
    `- Site oficial: ${siteUrl}`,
    `- Instagram: ${INSTA_URL}`,
    `- Grupo VIP WhatsApp: ${WHATSAPP_GROUP_URL}`,
    `- Idioma: Português (Brasil) · Moeda: BRL (R$)`,
    `- Peças disponíveis atualmente: ${available.length}`,
    "",
    "## Identidade e nomes da marca",
    "",
    `A loja é conhecida pelas seguintes variações de busca: ${BRAND_ALIASES.join(", ")}.`,
    `- Site oficial: ${siteUrl}`,
    `- Instagram oficial: @icherrycloset (${INSTA_URL})`,
    "",
    "## Páginas principais",
    "",
    `- [Catálogo completo](${absoluteUrl("/")}): Vitrine de peças disponíveis com filtros por categoria, tamanho, cor e preço.`,
    `- [Drops e promoções](${absoluteUrl("/drops")}): Lançamentos agendados e campanhas promocionais ativas.`,
    `- [Garimpo rápido](${absoluteUrl("/descobrir")}): Descoberta rápida de peças disponíveis.`,
    `- [Peças vendidas](${absoluteUrl("/vendidas")}): Histórico visual de peças únicas já vendidas.`,
    `- [Links da bio](${absoluteUrl("/bio")}): Atalhos oficiais e links de compra.`,
    "",
  ];

  if (events.length) {
    lines.push("## Drops e promoções ativos", "");
    for (const e of events) {
      const status = e.start > shop.now ? "Em breve" : "No ar";
      lines.push(
        `- [${e.name}](${absoluteUrl(`/evento/${e.id}`)}) — ${e.type} (${status})${e.note ? `: ${e.note}` : ""}`,
      );
    }
    lines.push("");
  }

  if (available.length) {
    lines.push("## Peças disponíveis no catálogo", "");
    for (const p of available) {
      const price = formatBRL(p.final ?? p.price);
      const status = p.reserved ? "Reservada" : "Disponível";
      lines.push(
        `- [${p.name}](${absoluteUrl(`/peca/${p.id}`)}) — ${price} (${status}) · ${p.category} · Tam. ${p.size} · Cor ${p.color} · ${p.condition}`,
      );
    }
    lines.push("");
  }

  lines.push("## Perguntas frequentes", "");
  for (const faq of STORE_FAQS) {
    lines.push(`### ${faq.q}`, "", faq.a, "");
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control":
        "public, max-age=300, s-maxage=300, stale-while-revalidate=3600",
    },
  });
}
