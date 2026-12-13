import * as webpush from "web-push";
import { send } from "@vercel/queue";
import { createHash } from "node:crypto";
import { reminders } from "../delivery.js";

const digest = (value) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
export async function setup(sql) {
  await sql.transaction([
    sql`create table if not exists cherry.push_keys(id integer primary key, keys jsonb not null)`,
    sql`create table if not exists cherry.devices(id text primary key, subscription jsonb not null)`,
    sql`create table if not exists cherry.alerts(id text primary key, expires timestamptz not null)`,
  ]);
  const [row] = await sql`select keys from cherry.push_keys where id=1`;
  if (row) return row.keys;
  await sql`insert into cherry.push_keys values(1,${JSON.stringify(webpush.generateVAPIDKeys())}::jsonb) on conflict do nothing`;
  return (await sql`select keys from cherry.push_keys where id=1`)[0].keys;
}
export async function subscribe(sql, body) {
  const { endpoint, keys, remove } = body;
  const url = new URL(endpoint);
  if (
    url.protocol !== "https:" ||
    url.port ||
    !/^(fcm\.googleapis\.com|([\w-]+\.)*push\.apple\.com|updates\.push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com)$/.test(
      url.hostname,
    )
  )
    return false;
  const id = digest(endpoint);
  if (remove) await sql`delete from cherry.devices where id=${id}`;
  else {
    if (!keys?.auth || !keys.p256dh) return false;
    const sub = { endpoint, keys };
    webpush.generateRequestDetails(sub, "test");
    await sql`insert into cherry.devices values(${id},${JSON.stringify(sub)}::jsonb) on conflict(id) do update set subscription=excluded.subscription`;
  }
  return true;
}
export async function schedule(products) {
  const now = Date.now();
  const jobs = reminders(products, now).filter(
    (j) => j.due <= now + 48 * 3600000,
  );
  const times = new Set(
    jobs.map((j) => Math.max(Math.ceil(now / 60000) * 60000, j.due)),
  );
  for (const time of times) {
    await send(
      "deliveries",
      { time },
      {
        delaySeconds: Math.max(0, Math.ceil((time - Date.now()) / 1000)),
        retentionSeconds: 259200,
        idempotencyKey: "delivery-" + time,
      },
    );
  }
}
export async function notify(db) {
  const { sql } = db;
  const keys = await setup(sql);
  const devices = await sql`select * from cherry.devices`;
  if (!devices.length) return;
  const { products } = await db.read();
  const now = Date.now();
  for (const job of reminders(products, now).filter((j) => j.due <= now)) {
    const product = products.find((p) => p.id === job.id);
    const time = new Date(job.at).toLocaleTimeString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      hour: "2-digit",
      minute: "2-digit",
    });
    const action = product.delivery.method === "home" ? "Entrega" : "Postagem";
    for (const device of devices) {
      const id = digest([device.id, job.id, job.at, job.kind]);
      const claim =
        await sql`insert into cherry.alerts values(${id},now()+interval '7 days') on conflict do nothing returning id`;
      if (!claim.length) continue;
      try {
        await webpush.sendNotification(
          device.subscription,
          JSON.stringify({
            title: action + " às " + time,
            body: product.name + " · Ver detalhes no painel",
            tag: id,
          }),
          {
            TTL: Math.min(3600, Math.ceil((job.at - now) / 1000)),
            vapidDetails: {
              ...keys,
              subject: "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL,
            },
          },
        );
      } catch (error) {
        if ([404, 410].includes(error.statusCode))
          await sql`delete from cherry.devices where id=${device.id}`;
        else {
          await sql`delete from cherry.alerts where id=${id}`;
          throw error;
        }
      }
    }
  }
}
