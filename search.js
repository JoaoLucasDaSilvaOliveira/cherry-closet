// The catalog is one JSON row. Keep the derived index in the same SQLite transaction.
export function indexCatalog(db) {
  const populate = (
    source,
  ) => `INSERT INTO inventory_fts(id,name,category,color,size,description)
 SELECT value->>'id',value->>'name',value->>'category',value->>'color',value->>'size',value->>'description'
 FROM json_each(${source},'$.products')`;
  db.exec(`BEGIN IMMEDIATE;
 CREATE VIRTUAL TABLE IF NOT EXISTS inventory_fts USING fts5(
 id UNINDEXED,name,category,color,size,description,tokenize='unicode61 remove_diacritics 2',prefix='2 3 4');
 CREATE TRIGGER IF NOT EXISTS inventory_changed AFTER UPDATE OF state ON shop BEGIN
 DELETE FROM inventory_fts;
 ${populate("NEW.state")};
 END;
 DELETE FROM inventory_fts;
 ${populate("(SELECT state FROM shop WHERE id=1)")};
 COMMIT;`);
  const query = db.prepare(
    "SELECT id FROM inventory_fts WHERE inventory_fts MATCH ? ORDER BY bm25(inventory_fts,0,10,5,4,3,1)",
  );
  return (input) => {
    const terms = termsFor(input).map(
      (group) => "(" + group.map((t) => '"' + t + '"*').join(" OR ") + ")",
    );
    return terms.length ? query.all(terms.join(" AND ")).map((r) => r.id) : [];
  };
}
export function termsFor(input) {
  const tokens = (
    input
      .slice(0, 180)
      .normalize("NFD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .match(/[a-z0-9]+/g) || []
  ).slice(0, 12);
  const words = tokens.filter(
    (t) => !["de", "com", "do", "da", "e", "em", "para"].includes(t),
  );
  const terms = (words.length ? words : tokens).map((word) => {
    const key = word.length > 3 ? word.replace(/s$/, "") : word;
    const group = [
      ["blusa", "blusinha"],
      ["camiseta", "tshirt", "tee"],
      ["calca", "jeans"],
      ["preta", "preto"],
      ["branca", "branco"],
      ["vestido", "vestidinho"],
    ].find((g) => g.includes(key));
    return group || [key];
  });
  return terms;
}
