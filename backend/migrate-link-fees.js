import { connect } from "./neon.js";
import { validate } from "../shop.js";

const db = connect();
const current = await db.read();
const counts = { withFees: 0, withoutFees: 0 };
const migrateLinks = (links) =>
  links.map((link) => {
    if (typeof link.hasFees === "boolean") return link;
    const hasFees = link.label.trim().toLowerCase() !== "instagram";
    counts[hasFees ? "withFees" : "withoutFees"]++;
    return { ...link, hasFees };
  });

const products = current.products.map((product) => ({
  ...product,
  links: migrateLinks(product.links),
  ...(product.beforeSale?.links && {
    beforeSale: {
      ...product.beforeSale,
      links: migrateLinks(product.beforeSale.links),
    },
  }),
}));
const next = { ...current, products, version: current.version + 1 };
validate(next);

if (process.argv.includes("--apply") && counts.withFees + counts.withoutFees) {
  if (!(await db.save(next, current.version)))
    throw Error("O catálogo mudou durante a migração. Execute novamente.");
  const saved = await db.read();
  if (
    saved.products.some((p) =>
      [...p.links, ...(p.beforeSale?.links || [])].some(
        (l) => typeof l.hasFees !== "boolean",
      ),
    )
  )
    throw Error("Há anúncios sem a indicação de taxas.");
}

console.log(counts);
