import { catalog, initial } from "../shop.js";
import { connect } from "./neon.js";
import { resolveRuntime } from "./runtime.js";

export async function readPublicCatalog() {
  const now = Date.now();
  try {
    const { store } = await resolveRuntime();
    const db = store || connect();
    const state = await db.read();
    return { ...catalog(state, now), now };
  } catch (err) {
    console.error("Falha ao carregar catálogo no SSR:", err?.code || err?.message);
    return { ...catalog(initial, now), now };
  }
}

export async function searchPublicCatalog(query) {
  if (!query || !query.trim()) return null;
  try {
    const { store } = await resolveRuntime();
    const db = store || connect();
    return await db.search(query, false);
  } catch {
    return null;
  }
}
