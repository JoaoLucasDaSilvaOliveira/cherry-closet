export function checkDeliveries(next, previous, restoreId) {
  const old = new Map(previous.products.map((p) => [p.id, p]));
  for (const product of next.products) {
    if (!product.sold) {
      delete product.delivery;
      continue;
    }
    const prior = old.get(product.id);
    const d = product.delivery;
    if (!d && (product.demo || prior?.sold)) continue;
    const postponed =
      d?.at === null && (prior?.sold || restoreId === product.id) && !d.done;
    if (
      !d ||
      !["home", "post"].includes(d.method) ||
      (!postponed &&
        (!Number.isSafeInteger(d.at) || d.at < 1 || d.at >= 253402300800000)) ||
      (d.done !== undefined && typeof d.done !== "boolean")
    )
      throw Error("Entrega inválida");
    for (const [key, limit] of [
      ["customer", 120],
      ["address", 450],
    ]) {
      if (typeof d[key] !== "string" || !d[key].trim() || d[key].length > limit)
        throw Error("Dados de entrega inválidos");
      d[key] = d[key].trim();
    }
  }
}

const hour = 3600000;
export function reminders(products, now) {
  const jobs = [];
  for (const { id, sold, delivery: d } of products) {
    if (!sold || !d || d.done || d.at === null || d.at <= now) continue;
    const midnight =
      Math.floor((d.at - 3 * hour) / (24 * hour)) * 24 * hour + 3 * hour;
    const before = d.at - hour;
    // For early appointments, bring the morning alert forward.
    const morning = Math.min(midnight + 8 * hour, before - hour);
    if (morning >= midnight && now < before)
      jobs.push({ id, at: d.at, due: morning, kind: "day" });
    jobs.push({ id, at: d.at, due: before, kind: "hour" });
  }
  return jobs;
}
