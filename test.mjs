import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(
  "create role anon;create role authenticated;create role service_role;begin;" +
    fs.readFileSync("supabase/migrations/001_velisse.sql", "utf8") +
    "commit;",
);
await db.exec(`set search_path=velisse,pg_catalog;
insert into products(id,name,price) values('a','Vestido',500);
insert into colors values('Negro','#111111');insert into sizes values('S');
insert into product_variants values('v','a','Negro','S',2);
insert into customers(details) values('{}');insert into orders(customer,total) select id,500 from customers;
insert into order_items values(1,'v',2,500,'Vestido');`);
for (const [state, n] of [
  ["Confirmado", 0],
  ["Confirmado", 0],
  ["Enviado", 0],
  ["Cancelado", 2],
  ["Cancelado", 2],
]) {
  await db.query("update orders set status=$1", [state]);
  assert.equal(
    (await db.query("select stock from product_variants")).rows[0].stock,
    n,
  );
}
await db.exec("set role anon");
await assert.rejects(db.query("select * from velisse.orders"));
console.log("OK");
await db.close();
