const cents = (value) => Math.round(value * 100);

export function campaignOffer(event, product = {}) {
  if (event.type === "Drop") return undefined;
  return event.perItem
    ? product.campaignOffer
    : { unit: event.unit ?? "%", value: event.discount };
}

export function validOffer(offer, price, required = false) {
  if (offer == null) return !required;
  const { unit, value } = offer;
  if (
    !["%", "R$"].includes(unit) ||
    !Number.isFinite(value) ||
    value < 0 ||
    (required && !value) ||
    cents(value) / 100 !== value
  )
    return false;
  if (unit === "%" && value >= 100) return false;
  if (price == null) return true;
  const result = afterDiscount(price, offer);
  return result > 0 && (!value || result < cents(price));
}

function afterDiscount(price, offer) {
  const full = cents(price);
  if (!offer?.value) return full;
  return offer.unit === "R$"
    ? full - cents(offer.value)
    : Math.round((full * (10000 - cents(offer.value))) / 10000);
}

export function priceFor(product, event) {
  const candidates = product.sold
    ? []
    : [event && campaignOffer(event, product), product.offer];
  let final = cents(product.price);
  let best;
  for (const offer of candidates) {
    const result = afterDiscount(product.price, offer);
    if (result > 0 && result < final) {
      final = result;
      best = offer;
    }
  }
  return {
    final: final / 100,
    discount: best?.value || 0,
    unit: best?.unit || "%",
  };
}

export function campaignHighlights(event, products) {
  if (event.type === "Drop") return [];
  const items = products.filter((p) => !p.sold && !p.demo);
  const prices = items.map((p) => priceFor(p, event));
  const maxima = [];
  for (const unit of ["%", "R$"]) {
    const values = prices
      .filter((p) => p.unit === unit && p.discount > 0)
      .map((p) => p.discount);
    if (!values.length) continue;
    const value = Math.max(...values);
    maxima.push({
      unit,
      value,
      upTo: values.length !== items.length || values.some((v) => v !== value),
    });
  }
  return maxima;
}
