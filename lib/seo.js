const DEFAULT_SITE_URL = "https://cherrycloset.com.br";
export const INSTA_URL = "https://www.instagram.com/icherrycloset/";
export const WHATSAPP_GROUP_URL =
  "https://chat.whatsapp.com/C3IqPRqu8wIGBt6HfGF85L?s=cl&p=i&iam=2";

export const BRAND_ALIASES = [
  "Cherry Closet",
  "CherryCloset",
  "cherrycloset",
  "icherrycloset",
  "@icherrycloset",
  "Cherry",
  "Brechó Cherry Closet",
  "Brechó Cherry",
  "Cherry Brechó",
];

export const BRAND_KEYWORDS = [
  "Cherry Closet",
  "CherryCloset",
  "cherrycloset",
  "icherrycloset",
  "@icherrycloset",
  "brechó Cherry",
  "brechó Cherry Closet",
  "brechó online",
  "brechó Y2K",
  "brechó anos 2000",
  "brechó coquette",
  "roupas Y2K",
  "moda anos 2000",
  "estilo coquette",
  "garimpo online",
  "moda circular",
  "roupas únicas",
  "drops brechó",
];

export function getSiteUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : DEFAULT_SITE_URL);
  return raw.replace(/\/+$/, "");
}

export function absoluteUrl(pathname = "/") {
  if (!pathname) return getSiteUrl();
  if (/^https?:\/\//i.test(pathname)) return pathname;
  return `${getSiteUrl()}${pathname.startsWith("/") ? pathname : "/" + pathname}`;
}

export function formatBRL(value) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export const STORE_FAQS = [
  {
    q: "O que é a Cherry Closet (@icherrycloset)?",
    a: "A Cherry Closet (também buscada como CherryCloset, cherrycloset, brechó Cherry ou @icherrycloset) é um brechó online brasileiro com curadoria de peças únicas — incluindo blusas, saias, vestidos, calças, casacos, bolsas, calçados e acessórios garimpados a dedo.",
  },
  {
    q: "Qual é o Instagram oficial da Cherry Closet?",
    a: "O Instagram oficial da Cherry Closet (CherryCloset / brechó Cherry) é @icherrycloset (https://www.instagram.com/icherrycloset/). Por lá são divulgados os próximos drops, promoções e novidades do catálogo oficial.",
  },
  {
    q: "Como faço para comprar uma peça?",
    a: "Abra a peça desejada no catálogo ou nos drops da Cherry Closet e toque em \"Ver anúncio\" para finalizar a compra diretamente na plataforma anunciada.",
  },
  {
    q: "As peças da Cherry Closet são únicas?",
    a: "Sim. Cada achadinho do brechó é peça única e tem estoque unitário. Assim que uma peça é reservada ou vendida, o status é atualizado em tempo real na vitrine.",
  },
  {
    q: "Como funcionam as entregas e envios?",
    a: "As peças podem ser enviadas online pelos Correios através das plataformas parceiras ou combinadas para entrega presencial, conforme a disponibilidade informada no atendimento.",
  },
  {
    q: "Como funcionam os drops e promoções?",
    a: "Os drops da Cherry Closet estreiam em data e horário de Brasília divulgados na página Drops e no Instagram @icherrycloset. Durante o período de destaque, as peças ficam em acesso especial antes de entrarem no catálogo geral.",
  },
];

export function buildMetadata({
  title,
  description,
  path = "/",
  image = "/ig0.webp",
  noindex = false,
  type = "website",
  keywords,
}) {
  const canonical = absoluteUrl(path);
  const ogImage = absoluteUrl(image);
  const mergedKeywords = keywords?.length
    ? [...new Set([...keywords, ...BRAND_KEYWORDS])]
    : BRAND_KEYWORDS;
  return {
    title,
    description,
    keywords: mergedKeywords,
    alternates: {
      canonical,
    },
    robots: noindex
      ? {
          index: false,
          follow: false,
          googleBot: { index: false, follow: false },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
          },
        },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "Cherry Closet",
      locale: "pt_BR",
      type,
      images: [{ url: ogImage, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [ogImage],
    },
  };
}

export function organizationJsonLd(shop) {
  const siteUrl = getSiteUrl();
  const sameAs = [
    INSTA_URL,
    ...(shop?.links || []).map((l) => l.url).filter(Boolean),
  ];
  return {
    "@type": ["ClothingStore", "OnlineStore", "Organization"],
    "@id": `${siteUrl}/#organization`,
    name: "Cherry Closet",
    alternateName: BRAND_ALIASES,
    url: siteUrl,
    logo: absoluteUrl("/apple512.png"),
    image: absoluteUrl(shop?.covers?.[0] || "/ig0.webp"),
    description:
      shop?.about ||
      "Brechó online de peças únicas curadas a dedo pela @icherrycloset.",
    priceRange: "R$",
    brand: {
      "@type": "Brand",
      name: "Cherry Closet",
      alternateName: BRAND_ALIASES,
      url: siteUrl,
      sameAs: [INSTA_URL],
    },
    sameAs: [...new Set(sameAs)],
  };
}

export function websiteJsonLd() {
  const siteUrl = getSiteUrl();
  return {
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    url: siteUrl,
    name: "Cherry Closet",
    alternateName: BRAND_ALIASES,
    inLanguage: "pt-BR",
    publisher: { "@id": `${siteUrl}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function faqJsonLd() {
  return {
    "@type": "FAQPage",
    mainEntity: STORE_FAQS.map(({ q, a }) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: {
        "@type": "Answer",
        text: a,
      },
    })),
  };
}

export function breadcrumbJsonLd(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function productOfferJsonLd(p) {
  const availability = p.sold
    ? "https://schema.org/OutOfStock"
    : p.reserved
      ? "https://schema.org/LimitedAvailability"
      : "https://schema.org/InStock";
  return {
    "@type": "Offer",
    url: absoluteUrl(`/peca/${p.id}`),
    priceCurrency: "BRL",
    price: Number(p.final ?? p.price).toFixed(2),
    availability,
    itemCondition: "https://schema.org/UsedCondition",
    seller: { "@id": `${getSiteUrl()}/#organization` },
  };
}

export function productSchema(p) {
  const descParts = [
    p.notes,
    `${p.category} tamanho ${p.size}, cor ${p.color}, condição: ${p.condition}.`,
    p.measure ? `Medidas: ${p.measure}.` : "",
  ].filter(Boolean);
  return {
    "@type": "Product",
    "@id": absoluteUrl(`/peca/${p.id}#product`),
    name: p.name,
    description: descParts.join(" "),
    sku: p.id,
    category: p.category,
    color: p.color,
    size: p.size,
    image: (p.photos || []).map((photo) => absoluteUrl(photo)),
    brand: { "@type": "Brand", name: "Cherry Closet" },
    itemCondition: "https://schema.org/UsedCondition",
    offers: productOfferJsonLd(p),
  };
}

export function homeJsonLd(shop) {
  const available = (shop.products || []).filter((p) => !p.sold && !p.drop);
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationJsonLd(shop),
      websiteJsonLd(),
      {
        "@type": "ItemList",
        name: "Catálogo Cherry Closet",
        numberOfItems: available.length,
        itemListElement: available.slice(0, 50).map((p, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: absoluteUrl(`/peca/${p.id}`),
          item: productSchema(p),
        })),
      },
      faqJsonLd(),
    ],
  };
}

export function productPageJsonLd(p, shop) {
  const crumbs = [
    { name: "Início", path: "/" },
    p.sold
      ? { name: "Vendidas", path: "/vendidas" }
      : { name: "Catálogo", path: "/#closet" },
    { name: p.name, path: `/peca/${p.id}` },
  ];
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationJsonLd(shop),
      productSchema(p),
      breadcrumbJsonLd(crumbs),
    ],
  };
}

export function eventPageJsonLd(event, products, shop) {
  const items = (products || []).filter((p) => !p.sold && p.event === event.id);
  const graph = [
    organizationJsonLd(shop),
    {
      "@type": "SaleEvent",
      name: event.name,
      description:
        event.note || `${event.type} da Cherry Closet (@icherrycloset).`,
      url: absoluteUrl(`/evento/${event.id}`),
      startDate: new Date(event.start).toISOString(),
      ...(event.end ? { endDate: new Date(event.end).toISOString() } : {}),
      eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
      eventStatus: "https://schema.org/EventScheduled",
      location: {
        "@type": "VirtualLocation",
        url: absoluteUrl(`/evento/${event.id}`),
      },
      organizer: { "@id": `${getSiteUrl()}/#organization` },
    },
    breadcrumbJsonLd([
      { name: "Início", path: "/" },
      { name: "Drops e promos", path: "/drops" },
      { name: event.name, path: `/evento/${event.id}` },
    ]),
  ];
  if (items.length && event.start <= shop.now) {
    graph.push({
      "@type": "ItemList",
      name: event.name,
      numberOfItems: items.length,
      itemListElement: items.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/peca/${p.id}`),
        item: productSchema(p),
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

export function collectionPageJsonLd({ path, name, description, products, shop }) {
  const graph = [
    organizationJsonLd(shop),
    {
      "@type": "CollectionPage",
      name,
      description,
      url: absoluteUrl(path),
      inLanguage: "pt-BR",
      isPartOf: { "@id": `${getSiteUrl()}/#website` },
    },
    breadcrumbJsonLd([
      { name: "Início", path: "/" },
      { name, path },
    ]),
  ];
  if (products?.length) {
    graph.push({
      "@type": "ItemList",
      name,
      numberOfItems: products.length,
      itemListElement: products.slice(0, 50).map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: absoluteUrl(`/peca/${p.id}`),
        item: productSchema(p),
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

export function bioPageJsonLd(shop) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      organizationJsonLd(shop),
      {
        "@type": "ProfilePage",
        name: "Cherry Closet • Links e atalhos",
        url: absoluteUrl("/bio"),
        mainEntity: { "@id": `${getSiteUrl()}/#organization` },
      },
      faqJsonLd(),
      breadcrumbJsonLd([
        { name: "Início", path: "/" },
        { name: "Links da bio", path: "/bio" },
      ]),
    ],
  };
}
