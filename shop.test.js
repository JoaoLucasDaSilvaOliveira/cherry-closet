import test from "node:test";
import assert from "node:assert/strict";
import { initial, catalog, validate, removeFromDrop } from "./shop.js";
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
test("drop estreia no horário e depois libera a peça no catálogo", () => {
  validate(shop);
  assert.equal(catalog(shop, 99).products.length, 0);
  assert.equal(catalog(shop, 100).products[0].final, 49.9);
  assert.equal(catalog(shop, 100).products[0].drop, "Inverno");
  assert.equal(catalog(shop, 200).products[0].drop, undefined);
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
import { cancelSale, recordSales, salesReport } from "./shop.js";
test("financeiro por intervalo em Brasília, virada do ano e vendas antigas", () => {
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
        soldAt: Date.parse("2026-01-01T02:59:59.999Z"),
      },
      { id: "b", sold: true, received: 7, cost: 2 },
    ],
  };
  recordSales(next, old, Date.parse("2026-01-01T03:00Z"));
  const report = (range) =>
    salesReport(next.products, range, Date.parse("2026-01-01T12:00Z"));
  assert.equal(report({ end: "2025-12-31" }).received, 9);
  assert.equal(report({ start: "2026-01-01" }).cost, 2);
  assert.equal(report({ start: "2025-12-31", end: "2025-12-31" }).received, 9);
  assert.equal(
    report({ start: "2025-12-31", end: "2026-01-01" }).sales.length,
    2,
  );
  assert.equal(report({}).sales.length, 3);
  assert.equal(report({}).received, 16);
  next.products.push({
    ...next.products[2],
    soldAt: Date.parse("2026-01-02T03:00Z"),
  });
  assert.equal(report({ start: "2026-01-01" }).received, 7);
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

test("desconto avulso permanece fora da campanha e o maior vence sem acumular", () => {
  const product = { ...p, price: 100, offer: { unit: "R$", value: 12.75 } };
  const campaign = { ...event, type: "Promoção", unit: "%", discount: 20 };
  const state = { ...shop, products: [product], events: [campaign] };
  validate(state);
  assert.equal(catalog(state, 99).products[0].final, 87.25);
  assert.equal(catalog(state, 100).products[0].final, 80);
  assert.equal(catalog(state, 200).products[0].final, 87.25);
  campaign.unit = "R$";
  product.offer = { unit: "%", value: 30 };
  assert.equal(catalog(state, 100).products[0].final, 70);
  assert.equal(catalog(state, 100).products[0].unit, "%");
  product.offer = undefined;
  assert.equal(catalog(state, 100).products[0].final, 80);
  campaign.discount = 100;
  assert.throws(() => validate(state));
});

test("a divulgação calcula os máximos por unidade só entre peças participantes à venda", () => {
  const products = [
    ["%", 10],
    ["%", 30],
    ["R$", 5.25],
    ["R$", 20],
  ].map(([unit, value], index) => ({
    ...p,
    id: "item-" + index,
    campaignOffer: { unit, value },
  }));
  const state = {
    ...shop,
    products,
    events: [{ ...event, type: "Promoção", perItem: true }],
  };
  validate(state);
  const data = catalog(state, 110);
  assert.deepEqual(
    data.products.map((x) => x.final),
    [44.91, 34.93, 44.65, 29.9],
  );
  assert.deepEqual(data.events[0].highlights, [
    { unit: "%", value: 30, upTo: true },
    { unit: "R$", value: 20, upTo: true },
  ]);
  products[1].sold = true;
  assert.equal(catalog(state, 110).events[0].highlights[0].value, 10);
  products[0].campaignOffer = undefined;
  assert.throws(() => validate(state));
});
test("cancelar venda restaura a disponibilidade anterior e desfazer recupera a entrega adiada", () => {
  for (const reserved of [true, false]) {
    const original = { ...p, reserved, sold: false };
    const sale = {
      ...p,
      sold: true,
      reserved: false,
      links: [],
      received: 40,
      channel: "Shopee",
      delivery: {
        customer: "Ana",
        address: "Rua A",
        method: "home",
        at: 10000000,
      },
    };
    const state = (item) => ({ products: [item] });
    recordSales(state(sale), state(original), 100);
    assert.ok(
      !(
        "beforeSale" in catalog({ ...shop, products: [sale] }, 150).products[0]
      ),
    );
    const postponed = { ...sale, delivery: { ...sale.delivery, at: null } };
    recordSales(state(postponed), state(sale));
    const returned = cancelSale(postponed);
    assert.deepEqual(returned, original);
    assert.equal(salesReport([returned]).received, 0);
    assert.deepEqual(reminders([returned], 1), []);
    checkDeliveries(state(postponed), state(returned), postponed.id);
    recordSales(state(postponed), state(returned), 200, postponed.id);
    assert.equal(postponed.soldAt, 100);
    assert.equal(salesReport([postponed]).received, 40);
    assert.equal(cancelSale(postponed).reserved, reserved);
  }
  assert.equal(cancelSale({ ...p, sold: true }).reserved, false);
});
test("adiar mantém a venda e só reagendar reativa os lembretes", () => {
  const at = Date.parse("2028-04-12T18:00Z");
  const item = {
    ...p,
    sold: true,
    received: 45,
    delivery: { customer: "Bia", address: "Rua A", method: "post", at },
  };
  const postponed = { ...item, delivery: { ...item.delivery, at: null } };
  const state = (product) => ({ products: [product] });
  checkDeliveries(state(postponed), state(item));
  assert.equal(salesReport([postponed]).received, 45);
  assert.deepEqual(reminders([postponed], at - 7200000), []);
  const resumed = {
    ...postponed,
    delivery: { ...postponed.delivery, at: at + 86400000 },
  };
  checkDeliveries(state(resumed), state(postponed));
  assert.deepEqual(
    reminders([resumed], at).map((job) => job.at),
    [at + 86400000, at + 86400000],
  );
  assert.throws(() => checkDeliveries(state(postponed), state(p)));
});

test("retira uma peça do drop e encerra ao retirar a última", () => {
  const other = { ...p, id: "second", reserved: true };
  const first = removeFromDrop({ ...shop, products: [p, other] }, event.id, {
    pieceId: p.id,
  });
  assert.deepEqual(
    catalog(first, 99).products.map((x) => x.id),
    [p.id],
  );
  assert.equal(first.events.length, 1);
  const last = removeFromDrop(first, event.id, { pieceId: other.id });
  assert.equal(last.events.length, 0);
  assert.equal(last.products[1].reserved, true);
  assert.equal(catalog(last, 99).products.length, 2);
  validate(last);
});
test("excluir drop preserva vendas e limpa referências às peças excluídas", () => {
  const sold = {
    ...p,
    id: "sold",
    sold: true,
    received: 40,
    delivery: { customer: "Ana" },
  };
  const outside = { ...p, id: "outside", event: "", look: [p.id, sold.id] };
  const data = { ...shop, products: [p, sold, outside] };
  const kept = removeFromDrop(data, event.id);
  assert.equal(kept.products.length, 3);
  assert.equal(kept.events.length, 0);
  const deleted = removeFromDrop(data, event.id, { deletePieces: true });
  assert.equal(deleted.events.length, 0);
  assert.deepEqual(
    deleted.products.map((x) => x.id),
    [sold.id, outside.id],
  );
  assert.deepEqual(deleted.products[1].look, [sold.id]);
  assert.equal(deleted.products[0].received, 40);
  assert.deepEqual(deleted.products[0].delivery, sold.delivery);
  validate(deleted);
});
