import { readPublicCatalog } from "../backend/catalog.js";
import { absoluteUrl } from "../lib/seo.js";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const shop = await readPublicCatalog();
  const now = new Date(shop.now || Date.now());

  const staticRoutes = [
    { path: "/", changeFrequency: "daily", priority: 1.0 },
    { path: "/drops", changeFrequency: "daily", priority: 0.9 },
    { path: "/descobrir", changeFrequency: "daily", priority: 0.8 },
    { path: "/vendidas", changeFrequency: "weekly", priority: 0.6 },
    { path: "/bio", changeFrequency: "weekly", priority: 0.7 },
  ].map(({ path, changeFrequency, priority }) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency,
    priority,
  }));

  const eventRoutes = (shop.events || []).map((e) => ({
    url: absoluteUrl(`/evento/${e.id}`),
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.85,
  }));

  const productRoutes = (shop.products || []).map((p) => ({
    url: absoluteUrl(`/peca/${p.id}`),
    lastModified: now,
    changeFrequency: p.sold ? "monthly" : "daily",
    priority: p.sold ? 0.4 : 0.8,
  }));

  return [...staticRoutes, ...eventRoutes, ...productRoutes];
}
