import { neon } from "@neondatabase/serverless";
import { termsFor } from "../search.js";
export function connect() {
  const sql = neon(process.env.DATABASE_URL);
  return {
    sql,
    async read() {
      const [row] = await sql`select state from cherry.store where id=1`;
      if (!row) throw Error("Catalog not initialized");
      return row.state;
    },
    async save(body, version) {
      return (
        (
          await sql`update cherry.store set state=${JSON.stringify(body)}::jsonb where id=1 and (state->>'version')::bigint=${version} returning id`
        ).length === 1
      );
    },
    async search(input, privateView) {
      const terms = termsFor(input);
      if (!terms.length) return [];
      const q = terms
        .map((group) => "(" + group.map((t) => t + ":*").join(" | ") + ")")
        .join(" & ");
      return (
        await sql`select id from cherry.inventory, to_tsquery('simple',${q}) term
 where document @@ term and (${privateView}::boolean or visible_at<=extract(epoch from now())*1000)
 order by ts_rank(document,term) desc,id`
      ).map((row) => row.id);
    },
    async put(url, bytes) {
      await sql`insert into cherry.photos(path,content) values(${url},decode(${bytes.toString("base64")},'base64'))`;
    },
    async get(url) {
      const [row] =
        await sql`select encode(content,'base64') as data from cherry.photos where path=${url}`;
      return row && Buffer.from(row.data, "base64");
    },
    async valid(hash) {
      return (
        (
          await sql`select 1 from cherry.sessions where hash=${hash} and expires>now()`
        ).length > 0
      );
    },
    async logout(hash) {
      await sql`delete from cherry.sessions where hash=${hash}`;
    },
    async login(hash) {
      await sql.transaction([
        sql`delete from cherry.sessions where expires<=now()`,
        sql`insert into cherry.sessions values(${hash},now()+interval '1 day')`,
      ]);
    },
    async attempt(ip) {
      const [r] =
        await sql`insert into cherry.attempts values(${ip},1,now()+interval '5 minutes')
 on conflict (ip) do update set tries=case when attempts.expires<=now() then 1 else attempts.tries+1 end,
 expires=case when attempts.expires<=now() then excluded.expires else attempts.expires end returning tries`;
      return r.tries <= 10;
    },
    async clear(ip) {
      await sql.transaction([
        sql`delete from cherry.attempts where ip=${ip} or expires<=now()`,
      ]);
    },
  };
}
