import { isDeepStrictEqual } from "node:util";
import { checkDeliveries } from "../delivery.js";
import { setup, subscribe, schedule, notify } from "./push.js";
import {
  createHash,
  randomUUID,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import sharp from "sharp";
import { catalog, validate, recordSales } from "../shop.js";
import { connect } from "./neon.js";

const digest = (value) => createHash("sha256").update(value).digest();
const hash = (value) => digest(value).toString("hex");
const json = (data, status = 200, headers = {}) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
export async function handle(
  req,
  ip,
  store,
  password = process.env.ADMIN_PASSWORD,
) {
  try {
    const db = store || connect();
    const url = new URL(req.url),
      path = url.pathname;
    if (path === "/api/photo" || path.startsWith("/uploads/")) {
      const key =
        path === "/api/photo"
          ? "/uploads/" + url.searchParams.get("file")
          : path;
      if (!/^\/uploads\/[a-f0-9-]+\.webp$/.test(key)) return json({}, 404);
      const photo = await db.get(key);
      return photo
        ? new Response(photo, {
            headers: {
              "Content-Type": "image/webp",
              "Cache-Control": "public,max-age=86400,immutable",
            },
          })
        : json({}, 404);
    }
    if (path === "/api/shop")
      return json({ ...catalog(await db.read()), now: Date.now() });
    if (path === "/api/schedule") {
      if (
        !process.env.CRON_SECRET ||
        req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
      )
        return json({}, 401);
      await notify(db);
      await db.sql`delete from cherry.alerts where expires<now()`;
      await schedule((await db.read()).products);
      return json({ ok: true });
    }
    const token = req.headers
      .get("cookie")
      ?.match(/(?:^|; )cherry=([a-f0-9]{64})/)?.[1];
    const key = token && password ? hash(token + password) : null;
    if (path === "/api/search") {
      const admin =
        url.searchParams.get("scope") === "admin" &&
        key &&
        (await db.valid(key));
      return json(await db.search(url.searchParams.get("q") || "", !!admin));
    }
    if (!password)
      return json({ error: "Configure ADMIN_PASSWORD no servidor." }, 503);
    if (
      ![
        "/api/admin",
        "/api/push",
        "/api/save",
        "/api/logout",
        "/api/login",
        "/api/upload",
      ].includes(path)
    )
      return json({}, 404);
    if (path !== "/api/login" && (!key || !(await db.valid(key))))
      return json({ error: "Entre novamente." }, 401);
    if (path === "/api/admin" && req.method === "GET")
      return json(await db.read());
    const origin = req.headers.get("origin");
    if (
      req.method !== "POST" ||
      req.headers.get("x-cherry") !== "1" ||
      (origin && new URL(origin).host !== (req.headers.get("host") || url.host))
    )
      return json({}, 403);
    const cookie = (id, seconds) => ({
      "Set-Cookie":
        "cherry=" +
        id +
        "; HttpOnly; SameSite=Strict; Path=/; Max-Age=" +
        seconds +
        (url.protocol === "https:" ||
        req.headers.get("x-forwarded-proto") === "https"
          ? "; Secure"
          : ""),
    });
    if (path === "/api/logout") {
      await db.logout(key);
      return json({}, 200, cookie("", 0));
    }
    if (path === "/api/upload") {
      const bytes = Buffer.from(await req.arrayBuffer());
      if (bytes.length > 4000000)
        return json({ error: "Foto acima de 4 MB." }, 413);
      const photo = await sharp(bytes, { limitInputPixels: 64000000 })
        .rotate()
        .resize(1600, 2000, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 86 })
        .toBuffer()
        .catch(() => null);
      if (!photo || photo.length > 3000000)
        return json(
          { error: "Use uma imagem menor em JPG, PNG ou WebP." },
          400,
        );
      const key = "/uploads/" + randomUUID() + ".webp";
      await db.put(key, photo);
      return json({ url: key });
    }
    const body = await req.json();
    if (path === "/api/push") {
      if (!db.sql || process.env.VERCEL_ENV !== "production")
        return json(
          { error: "Avisos disponíveis no painel de produção." },
          400,
        );
      const { publicKey } = await setup(db.sql);
      if (body.endpoint) {
        if (!(await subscribe(db.sql, body)))
          return json({ error: "Dispositivo inválido." }, 400);
        if (!body.remove) await schedule((await db.read()).products);
      }
      return json({ publicKey });
    }
    if (path === "/api/login") {
      const client = hash(ip || "unknown");
      if (!(await db.attempt(client)))
        return json({ error: "Tente de novo em cinco minutos." }, 429);
      if (
        typeof body.password !== "string" ||
        !timingSafeEqual(digest(password), digest(body.password))
      )
        return json({ error: "Senha incorreta." }, 401);
      const id = randomBytes(32).toString("hex");
      await db.clear(client);
      await db.login(hash(id + password));
      return json(await db.read(), 200, cookie(id, 86400));
    }
    if (path === "/api/save") {
      const prev = await db.read();
      const version = body.version;
      if (version !== prev.version)
        return json({ error: "Recarregue o painel. O catálogo mudou." }, 409);
      try {
        const restoreId = body.restoreSaleId;
        delete body.restoreSaleId;
        checkDeliveries(body, prev, restoreId);
        recordSales(body, prev, Date.now(), restoreId);
        validate(body);
        const previousProducts = new Map(prev.products.map((p) => [p.id, p]));
        for (const product of body.products) {
          const previous = previousProducts.get(product.id);
          if (
            product.links.some((link) => typeof link.hasFees !== "boolean") &&
            !isDeepStrictEqual(product.links, previous?.links)
          )
            return json(
              { error: "Informe se cada anúncio está sujeito a taxas." },
              400,
            );
        }
        for (const drop of body.events.filter((e) => e.type === "Drop")) {
          const moved = body.products.some(
            (p) =>
              p.event === drop.id &&
              previousProducts.has(p.id) &&
              previousProducts.get(p.id).event !== drop.id,
          );
          if (moved)
            return json(
              { error: "Cadastre peças novas diretamente no drop." },
              400,
            );
        }
        for (const campaign of body.events) {
          const prior = prev.events.find((e) => e.id === campaign.id);
          if (isDeepStrictEqual(prior, campaign)) continue;
          if (
            !body.products.some(
              (p) => p.event === campaign.id && !p.sold && !p.demo,
            )
          )
            return json(
              { error: "Selecione pelo menos uma peça para a campanha." },
              400,
            );
        }
      } catch {
        return json({ error: "Revise dados, datas e anúncios." }, 400);
      }
      body.version++;
      if (!(await db.save(body, version)))
        return json({ error: "Recarregue o painel. O catálogo mudou." }, 409);
      if (process.env.VERCEL_ENV === "production") {
        try {
          await schedule(body.products);
        } catch {
          return json({ ...body, pushWarning: true });
        }
      }
      return json(body);
    }
    return json({}, 404);
  } catch (e) {
    console.error("Falha na API", e.code || e.name);
    return json(
      { error: "Não foi possível concluir a operação. Tente de novo." },
      503,
    );
  }
}
