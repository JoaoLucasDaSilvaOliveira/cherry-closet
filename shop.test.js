import test from "node:test";
import assert from "node:assert/strict";
import { initial, catalog, validate } from "./shop.js";
const event = {
  id: "winter",
  name: "Inverno",
  type: "Drop",
  start: 100,
  end: 200,
  discount: 25,
};
const p = {
  ...initial.products[0],
  demo: false,
  id: "abc",
  event: event.id,
  cost: 20,
  price: 49.9,
  links: [{ label: "Shopee", url: "https://example.org" }],
};
const shop = { ...initial, products: [p], events: [event] };
test("drop abre no horário, encerra desconto e mantém peça disponível", () => {
  validate(shop);
  assert.equal(catalog(shop, 99).products.length, 0);
  assert.equal(catalog(shop, 100).products[0].final, 37.43);
  assert.equal(catalog(shop, 200).products[0].final, 49.9);
  assert.deepEqual(catalog(shop, 200).events, []);
});
test("promoção não esconde produto", () =>
  assert.equal(
    catalog({ ...shop, events: [{ ...event, type: "Promoção" }] }, 99)
      .products[0].final,
    49.9,
  ));
test("custos, cartinha e receita privados, vendida sem links", () => {
  const s = catalog(
    { ...shop, products: [{ ...p, sold: true, received: 39, channel: "OLX" }] },
    150,
  );
  assert(!("letter" in s));
  for (const k of ["received", "cost", "channel"])
    assert(!(k in s.products[0]));
  assert.deepEqual(s.products[0].links, []);
});
test("exige anúncio HTTPS", () => {
  for (const links of [[], [{ label: "OLX", url: "javascript:alert(1)" }]])
    assert.throws(() => validate({ ...shop, products: [{ ...p, links }] }));
});
test("importação preserva reservas e vendas sem anúncios de compra", () => {
  validate(initial);
  const data = catalog(initial);
  assert.equal(data.products.length, 8);
  assert.equal(data.products.filter((x) => x.sold).length, 3);
  assert.equal(data.products.filter((x) => x.reserved).length, 1);
  assert.deepEqual(
    catalog({ ...shop, products: [{ ...p, reserved: true }] }, 110).products[0]
      .links,
    [],
  );
});
import { recordSales, salesReport } from "./shop.js";
test("financeiro por mês em Brasília, virada do ano e vendas antigas", () => {
  const past = { id: "old", sold: true, cost: 0 };
  const old = { products: [past] };
  const next = {
    products: [
      { ...past },
      {
        id: "a",
        sold: true,
        cost: 3,
        received: 9,
        soldAt: Date.parse("2026-01-01T02:59Z"),
      },
      { id: "b", sold: true, received: 7, cost: 2 },
    ],
  };
  recordSales(next, old, Date.parse("2026-01-01T03:00Z"));
  assert.equal(salesReport(next.products, "2025-12").received, 9);
  assert.equal(salesReport(next.products, "2026-01").cost, 2);
  assert.equal(salesReport(next.products, "unknown").sales.length, 1);
  assert.equal(salesReport(next.products, "all").received, 16);
});

import { checkDeliveries, reminders } from "./delivery.js";
test("entregas privadas, obrigatórias nas novas vendas e removidas ao desfazer", () => {
  const item = { ...p, sold: true };
  const next = { ...shop, products: [item] };
  assert.throws(() => checkDeliveries(next, shop));
  checkDeliveries(next, next);
  const at = Date.parse("2026-12-14T18:00Z");
  item.delivery = {
    method: "home",
    customer: "Ana",
    address: "Rua das Flores",
    at,
  };
  checkDeliveries(next, shop);
  assert.equal(catalog(next, 200).products[0].delivery, undefined);
  assert.deepEqual(
    reminders([item], at - 9 * 3600000).map((j) => j.due),
    [at - 7 * 3600000, at - 3600000],
  );
  item.delivery.done = true;
  assert.deepEqual(reminders([item], at - 1), []);
  item.sold = false;
  checkDeliveries(next, shop);
  assert.equal(item.delivery, undefined);
});
