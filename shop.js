import {
  campaignOffer,
  campaignHighlights,
  priceFor,
  validOffer,
} from "./pricing.js";
import { pieces } from "./instagram.js";
export const categories = [
  "Blusas",
  "Saias",
  "Vestidos",
  "Calças",
  "Casacos",
  "Bolsas",
  "Calçados",
  "Acessórios",
  "Outros",
];
export const initial = {
  categories,
  covers: [],
  version: 0,
  demo: false,
  events: [],
  links: [],
  about:
    "A Cherry Closet é um brechó online de peças únicas. Cada achadinho é escolhido a dedo pra ganhar uma nova história com você.",
  letter: "Bem-vinda ao painel da Cherry Closet!",
  products: pieces,
};
export function removeFromDrop(
  shop,
  dropId,
  { pieceId, deletePieces = false } = {},
) {
  if (!shop.events.some((e) => e.id === dropId && e.type === "Drop"))
    throw Error("Drop não encontrado.");
  const members = shop.products.filter((p) => p.event === dropId);
  if (pieceId && !members.some((p) => p.id === pieceId))
    throw Error("Peça fora do drop.");
  const removeDrop =
    !pieceId || !members.some((p) => !p.sold && p.id !== pieceId);
  const deleted = new Set(
    !pieceId && deletePieces
      ? members.filter((p) => !p.sold).map((p) => p.id)
      : [],
  );
  const products = shop.products
    .filter((p) => !deleted.has(p.id))
    .map((p) => {
      if (p.look?.some((id) => deleted.has(id)))
        p = { ...p, look: p.look.filter((id) => !deleted.has(id)) };
      if (p.event !== dropId || (!removeDrop && p.id !== pieceId)) return p;
      const { event, campaignOffer, ...released } = p;
      return released;
    });
  return {
    ...shop,
    products,
    events: removeDrop
      ? shop.events.filter((e) => e.id !== dropId)
      : shop.events,
  };
}

export function phase(e, now = Date.now()) {
  return now < e.start
    ? "Em breve"
    : e.end && now >= e.end
      ? "Encerrado"
      : "No ar";
}
export function display(p, events, now = Date.now()) {
  const event = events.find((e) => e.id === p.event);
  const state = event && phase(event, now);

  return {
    ...p,
    event: state === "No ar" ? p.event : null,
    drop: state === "No ar" && event.type === "Drop" ? event.name : undefined,
    hidden: state === "Em breve" && event.type === "Drop",
    ...priceFor(p, state === "No ar" ? event : null),
  };
}
export function catalog(s, now = Date.now()) {
  return {
    categories: s.categories || categories,
    covers: s.covers,
    version: s.version,
    about: s.about,
    links: s.links,
    events: s.events
      .filter((e) => phase(e, now) !== "Encerrado")
      .map((e) => ({
        ...e,
        highlights: campaignHighlights(
          e,
          s.products.filter((p) => p.event === e.id),
        ),
      })),
    products: s.products
      .filter((p) => !p.demo || s.demo)
      .map((p) => display(p, s.events, now))
      .filter((p) => !p.hidden)
      .map(
        ({
          cost,
          received,
          channel,
          delivery,
          beforeSale,
          offer,
          campaignOffer,
          ...p
        }) => ({
          ...p,
          links: p.sold
            ? []
            : p.reserved
              ? p.links.filter((l) => l.label === "Instagram")
              : p.links,
        }),
      ),
  };
}
export function validate(s) {
  const check = (x) => {
    if (!x) throw Error("Revise os dados, datas e links HTTPS.");
  };
  const str = (x) => typeof x === "string" && x.trim() && x.length <= 5000;
  const money = (x) => Number.isFinite(x) && x >= 0 && x < 1e7;
  const links = (ls) => {
    check(Array.isArray(ls));
    for (const l of ls)
      check(
        str(l.label) &&
          str(l.url) &&
          /^https:\/\/[^/]/i.test(l.url) &&
          URL.canParse(l.url),
      );
  };
  check(str(s.about) && str(s.letter) && typeof s.demo === "boolean");
  const names = s.categories || categories;
  check(
    Array.isArray(names) &&
      names.length &&
      names.every(
        (k) =>
          str(k) &&
          k.length <= 40 &&
          k.trim() === k &&
          k.toLowerCase() !== "todas",
      ) &&
      new Set(names.map((k) => k.toLowerCase())).size === names.length,
  );
  links(s.links);
  check(
    s.covers.length <= 2 &&
      s.covers.every((f) => !f || /^\/uploads\/[a-f0-9-]+\.webp$/.test(f)),
  );
  const ids = new Set();
  for (const x of [...s.events, ...s.products]) {
    check(/^[a-zA-Z0-9-]+$/.test(x.id) && !ids.has(x.id) && str(x.name));
    ids.add(x.id);
  }
  for (const e of s.events)
    check(
      ["Drop", "Promoção"].includes(e.type) &&
        Number.isFinite(e.start) &&
        (e.type === "Drop"
          ? Number.isFinite(e.end) && e.end > e.start
          : !e.end || e.end > e.start) &&
        (e.perItem === undefined || typeof e.perItem === "boolean") &&
        (e.perItem ||
          validOffer(campaignOffer(e), undefined, e.type === "Promoção")),
    );
  for (const p of s.products) {
    const event = s.events.find((e) => e.id === p.event);
    check(validOffer(p.offer, p.price));
    if (event && !p.sold && !p.demo)
      check(
        validOffer(campaignOffer(event, p), p.price, event.type === "Promoção"),
      );
    check(
      str(p.size) &&
        str(p.color) &&
        str(p.condition) &&
        !(p.sold && p.reserved) &&
        names.includes(p.category) &&
        money(p.price) &&
        p.price > 0 &&
        (p.demo || money(p.cost)) &&
        (!p.sold || p.demo || p.archived || money(p.received)) &&
        (!p.event || s.events.some((e) => e.id === p.event)),
    );
    check(
      p.photos.length &&
        p.photos.length <= 8 &&
        p.photos.every((f) =>
          /^\/(piece[0-7]|ig(?:[0-9]|10)|uploads\/[a-f0-9-]+)\.webp$/.test(f),
        ),
    );
    links(p.links);
    check(
      p.links.every(
        (l) => l.hasFees === undefined || typeof l.hasFees === "boolean",
      ),
    );
    check(p.demo || p.sold || p.links.length);
  }
}

export function cancelSale(product) {
  const {
    beforeSale,
    received,
    channel,
    delivery,
    soldAt,
    archived,
    ...piece
  } = product;
  return {
    ...piece,
    sold: false,
    archived: false,
    reserved: !!beforeSale?.reserved,
    links: beforeSale?.links?.length ? beforeSale.links : piece.links,
  };
}

// Historical sales without a known timestamp remain unassigned.
export function recordSales(next, previous, now = Date.now(), restoreId) {
  const old = new Map(previous.products.map((p) => [p.id, p]));
  for (const p of next.products) {
    if (!p.sold) {
      delete p.soldAt;
      delete p.beforeSale;
      continue;
    }
    const prior = old.get(p.id);
    if (prior?.sold) p.beforeSale = prior.beforeSale;
    else
      p.beforeSale = { reserved: !!prior?.reserved, links: prior?.links || [] };
    if (p.soldAt == null && p.id !== restoreId) {
      if (prior?.sold) {
        if (prior.soldAt != null) p.soldAt = prior.soldAt;
      } else p.soldAt = now;
    }
    if (
      p.soldAt != null &&
      (!Number.isSafeInteger(p.soldAt) ||
        p.soldAt <= 0 ||
        p.soldAt >= 253402300800000)
    )
      throw Error("Data de venda inválida");
  }
}
const brasiliaDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function salesReport(
  products,
  { start = "", end = "" } = {},
  now = Date.now(),
) {
  const until = end || brasiliaDate.format(now);
  const sales = products
    .filter((p) => {
      if (!p.sold) return false;
      if (!start && !end) return true;
      if (!p.soldAt) return false;
      const day = brasiliaDate.format(p.soldAt);
      return day >= start && day <= until;
    })
    .sort((a, b) => (b.soldAt || 0) - (a.soldAt || 0));
  const confirmed = sales.filter((p) => Number.isFinite(p.received));
  const sum = (k) =>
    confirmed.reduce((n, p) => n + Math.round(p[k] * 100), 0) / 100;
  return {
    sales,
    count: confirmed.length,
    received: sum("received"),
    cost: sum("cost"),
  };
}
