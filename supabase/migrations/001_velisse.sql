create schema velisse;
revoke all on schema velisse from public, anon, authenticated, service_role;
set local search_path = velisse, pg_catalog;
create table admin_users(id uuid primary key);
create table categories(name text primary key);
create table collections(name text primary key);
create table colors(name text primary key,hex text not null);
create table sizes(name text primary key);
create table materials(name text primary key);
create table products(id text primary key,name text not null,price integer not null check(price>0),previous integer default 0,category text references categories,description text,care text,active boolean default true,demo boolean default false,created timestamptz default now());
create table product_collections(product text references products on delete cascade,collection text references collections,primary key(product,collection));
create table product_materials(product text references products on delete cascade,material text references materials,primary key(product,material));
create table product_images(product text references products on delete cascade,color text references colors,photo text not null,primary key(product,color,photo));
create table product_variants(id text primary key,product text not null references products on delete cascade,color text not null references colors,size text not null references sizes,stock integer not null check(stock>=0),unique(product,color,size));
create table settings(id int primary key check(id=1),config jsonb not null);
create table banners(id int generated always as identity primary key,content text,active boolean default true);
create table discounts(code text primary key,percent integer check(percent between 1 and 100),active boolean default true);
create table customers(id uuid primary key default gen_random_uuid(),details jsonb not null);
create table orders(id bigint generated always as identity primary key, customer uuid not null references customers,total bigint not null check(total>=0),status text not null default 'Pendiente' check(status in ('Pendiente','Confirmado','En preparación','Enviado','Entregado','Cancelado')),created timestamptz default now(),source text);
create index velisse_rate on orders(source,created);
create table order_items(booking bigint references orders,variant text references product_variants,qty integer not null check(qty>0),price integer not null,name text not null,primary key(booking,variant));
create index items_variant on order_items(variant);
create table inventory_movements(id bigint generated always as identity primary key,variant text references product_variants,booking bigint references orders,delta integer not null,created timestamptz default now(),unique(booking,variant,delta));
create function manage_stock() returns trigger language plpgsql set search_path=velisse,pg_catalog as $$
declare i record; direction int;
begin
 if old.status=new.status then return new; end if;
 if old.status='Cancelado' or new.status='Pendiente' or (old.status='Pendiente' and new.status not in ('Confirmado','Cancelado')) then raise exception 'Estado inválido'; end if;
 direction:=case when old.status='Pendiente' and new.status='Confirmado' then -1 when old.status<>'Pendiente' and new.status='Cancelado' then 1 else 0 end;
 if direction<>0 then
 for i in select * from order_items where booking=new.id order by variant loop
 update product_variants set stock=stock+direction*i.qty where id=i.variant;
 insert into inventory_movements(variant,booking,delta) values(i.variant,new.id,direction*i.qty);
 end loop;
 end if; return new;
end $$;
create trigger change_stock before update of status on orders for each row execute function manage_stock();
do $$ declare t text; begin for t in select tablename from pg_tables where schemaname='velisse' loop execute format('alter table velisse.%I enable row level security',t); execute format('create policy deny_clients on velisse.%I for all to anon, authenticated using(false) with check(false)',t); end loop; end $$;
revoke all on all tables in schema velisse from public,anon,authenticated,service_role;
revoke all on all sequences in schema velisse from public,anon,authenticated,service_role;
revoke all on all functions in schema velisse from public,anon,authenticated,service_role;
