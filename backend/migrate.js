import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import { connect } from "./neon.js";
import { initial, validate } from "../shop.js";
const store = connect(),
  { sql } = store;
const dir = process.env.DATA_DIR || "data";
const local = new DatabaseSync(dir + "/cherry.db", { readOnly: true });
const state = JSON.parse(
  local.prepare("select state from shop where id=1").get()?.state ||
    JSON.stringify(initial),
);
local.close();
validate(state);
const photos = [
  ...new Set([...state.covers, ...state.products.flatMap((p) => p.photos)]),
].filter((f) => f?.startsWith("/uploads/"));
const insert = photos.map(
  (f) =>
    sql`insert into cherry.photos(path,content) values(${f},decode(${readFileSync(dir + f).toString("base64")},'base64')) on conflict do nothing`,
);
await sql.transaction([
  sql`create schema if not exists cherry`,
  sql`create extension if not exists unaccent`,
  sql`create table if not exists cherry.store(id int primary key check(id=1),state jsonb not null)`,
  sql`create table if not exists cherry.photos(path text primary key,content bytea not null)`,
  sql`create table if not exists cherry.sessions(hash text primary key, expires timestamptz not null)`,
  sql`create table if not exists cherry.attempts(ip text primary key,tries int not null, expires timestamptz not null)`,
  sql`create table if not exists cherry.inventory(id text primary key,document tsvector not null, visible_at bigint not null)`,
  sql`create index if not exists inventory_search on cherry.inventory using gin(document)`,
  sql`create or replace function cherry.reindex_store() returns trigger language plpgsql as $$
begin
 delete from cherry.inventory;
 insert into cherry.inventory
 select p->>'id',
 setweight(to_tsvector('simple',unaccent(p->>'name')),'A') ||
 setweight(to_tsvector('simple',unaccent(concat_ws(' ',p->>'category',p->>'color',p->>'size'))),'B') ||
 setweight(to_tsvector('simple',unaccent(coalesce(p->>'description',''))),'C'),
 coalesce((select (e->>'start')::bigint from jsonb_array_elements(new.state->'events') e where e->>'id'=p->>'event' and e->>'type'='Drop'),0)
 from jsonb_array_elements(new.state->'products') p
 where not coalesce((p->>'demo')::boolean,false) or (new.state->>'demo')::boolean;
 return new;
end $$`,
  sql`create or replace trigger store_changed after insert or update on cherry.store for each row execute function cherry.reindex_store()`,
  ...insert,
  sql`insert into cherry.store values(1,${JSON.stringify(state)}::jsonb) on conflict do nothing`,
]);
if (!isDeepStrictEqual(await store.read(), state))
  throw Error("Catálogo remoto diferente. Nenhum catálogo foi sobrescrito.");
for (const f of photos)
  if (!readFileSync(dir + f).equals(await store.get(f)))
    throw Error("Foto divergente");
console.log(
  "Verificação OK",
  state.products.length,
  "peças,",
  photos.length,
  "uploads, versão",
  state.version,
  "• busca",
  await store.search("coracao", false),
);
