import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
const url=new URL(process.env.DATABASE_URL||'');
assert(['localhost','127.0.0.1'].includes(url.hostname)&&url.pathname==='/dziki_admin_orders_test');
const {prisma}=await import('../build/server/db.js');
const {default:Fastify}=await import('fastify');
const file=path.resolve('build/server/adminOrders.test.mjs');
let src=await fs.readFile('build/server/adminOrders.js','utf8');
await fs.writeFile(file,src.replace("import { currentUser } from './auth.js';",'const currentUser=async()=>globalThis.testUser;'));
const app=Fastify();(await import(file)).registerAdminOrders(app);
try {
 for(const sql of [
 'DROP TABLE IF EXISTS orders,items,users',
 'CREATE TABLE users(id text PRIMARY KEY,full_name text,email text)',
 'CREATE TABLE items(id text PRIMARY KEY,seller_id text,title text,legacy_id text,images text[])',
 'CREATE TABLE orders(id text,legacy_id text,item_id text,buyer_id text,buyer_name text,guest_email text,created_at timestamp,payment_confirmed_at timestamp,status text,payment_status text,payment_method text,quantity int,variant_size text,amount numeric,shipping_cost numeric,total_amount numeric,basket jsonb)',
 "INSERT INTO users VALUES ('buyer','Kupujący','buyer@example.test'),('seller','Twórca','seller@example.test')",
 "INSERT INTO items VALUES ('item','seller','Plakat 100%','old-item',ARRAY['/test-image.jpg'])",
 "INSERT INTO orders SELECT 'order-'||n,NULL,'item',CASE WHEN n=1 THEN NULL ELSE 'buyer' END,NULL,'guest@example.test','2026-12-07 12:00'::timestamp,NULL,CASE WHEN n=30 THEN 'CANCELLED' ELSE 'DELIVERED' END,CASE WHEN n<=20 THEN 'PAID' ELSE 'PENDING' END,'BLIK',1,'A3',49,10,59,NULL FROM generate_series(1,30) n"
 ]) await prisma.$executeRawUnsafe(sql);
 globalThis.testUser=null;assert.equal((await app.inject('/api/admin/orders')).statusCode,401);
 globalThis.testUser={role:'USER'};assert.equal((await app.inject('/api/admin/orders')).statusCode,403);
 globalThis.testUser={role:'ADMIN'};
 const get=async q=>{const r=await app.inject('/api/admin/orders'+q);assert.equal(r.statusCode,200,r.body);assert.match(r.headers['cache-control'],/no-store/);return r.json();};
 let d=await get('');assert.equal(d.summary.count,30);assert.equal(d.orders[0].item_id,'old-item');assert.equal(d.orders[0].image,'/test-image.jpg');assert.equal(d.orders.length,25);assert.equal(Number(d.summary.paid_total),1180);assert.equal(d.summary.cancelled,1);
 d=await get('?page=2');assert.equal(d.orders.length,5);assert.equal(d.summary.count,30);
 assert.equal((await get('?payment=PAID')).summary.count,20);
 assert.equal((await get('?status=CANCELLED')).summary.count,1);
 assert.equal((await get('?from=2026-12-07&to=2026-12-07')).summary.count,30);
 assert.equal((await get('?from=2026-12-08')).summary.count,0);
 assert.equal((await get('?q=guest%40example.test')).summary.count,30);
 assert.equal((await get('?q=100%25')).summary.count,30);
 assert.equal((await get('?q=_')).summary.count,0);
 assert.equal((await get('?q=%27%20OR%201%3D1--')).summary.count,0);
 for(const q of ['?from=2026-02-30','?from=2026-12-08&to=2026-12-07','?page=0','?payment=INVALID'])assert.equal((await app.inject('/api/admin/orders'+q)).statusCode,400);
 await prisma.$executeRawUnsafe("UPDATE orders SET created_at='2026-01-01' WHERE id='order-1'");
 assert.equal((await get('?sort=created_date')).orders[0].id,'order-1');
 assert.notEqual((await get('?sort=-created_date')).orders[0].id,'order-1');
 await prisma.$executeRawUnsafe("INSERT INTO items VALUES ('second','seller','AAA produkt',NULL,ARRAY[]::text[])");
 await prisma.$executeRawUnsafe("UPDATE orders SET item_id='second' WHERE id='order-1'");
 assert.equal((await get('?sort=name')).orders[0].id,'order-1');
 assert.notEqual((await get('?sort=-name')).orders[0].id,'order-1');
 assert.equal((await app.inject('/api/admin/orders?sort=unsafe')).statusCode,400);
 console.log('PASS admin authorization, pagination, full totals, dates, status/payment/search, wildcard escaping, SQL injection, invalid filters, no-store');
} finally {await app.close();await prisma.$disconnect();await fs.unlink(file);}
