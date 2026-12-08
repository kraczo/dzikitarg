import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import Fastify from 'fastify';
import {z} from 'zod';
import {adminList,adminSortField,adminDate} from '../src/lib/adminLists.js';
const source=await fs.readFile('build/server/entities.js','utf8');
const start=source.indexOf('function sortRows('),end=source.indexOf('async function requireUser',start);
const sortRows=new Function(source.slice(start,end)+';return sortRows;')();
const rows=[{id:'a',full_name:'Żaneta',listing_count:2},{id:'b',full_name:'Adam',listing_count:100},{id:'c',full_name:'Łukasz',listing_count:10}];
assert.deepEqual(sortRows([...rows],'-listing_count').map(x=>x.listing_count),[100,10,2]);
assert.deepEqual(sortRows([...rows],'full_name').map(x=>x.full_name),['Adam','Łukasz','Żaneta']);
assert.equal(adminSortField('-name','full_name'),'-full_name');
const rstart=source.indexOf("app.get('/api/entities/:entity',"),rend=source.indexOf("app.post('/api/entities/:entity',",rstart);
const app=Fastify();let role='ADMIN';
new Function('app','z','entityName','currentUser','findPublic','serialize','sortRows','matches','prisma','publicId','date',source.slice(rstart,rend))(
 app,z,z.enum(['User','Item']),async()=>({role,email:'test@example.test'}),async()=>rows,(_,row)=>row,sortRows,()=>true,
 {order:{groupBy:async args=>{assert.equal(args.where.paymentStatus,'PAID');assert.equal(args.where.status.not,'CANCELLED');return [{itemId:'owner',_count:{_all:1},_max:{createdAt:new Date('2026-12-07T14:02:00Z'),paymentConfirmedAt:null}}];}},item:{findMany:async()=>[{id:'owner',legacyId:'b'}],groupBy:async()=>[{sellerId:'owner',_count:{_all:100}}]},user:{findMany:async()=>[{id:'owner',legacyId:'b'}]}},row=>row.legacyId??row.id,value=>value instanceof Date?value.toISOString():value);
try{
 const r=await app.inject('/api/entities/User?sort=-listing_count&limit=1');assert.equal(r.statusCode,200);assert.equal(r.json()[0].id,'b');assert.equal(r.json()[0].listing_count,100);
 assert.equal((await app.inject('/api/entities/User?sort=-listing_count&limit=1&offset=1')).json()[0].id,'a');
 const dated=(await app.inject('/api/entities/Item?sort=id')).json();assert.equal(dated[1].last_paid_order_date,'2026-12-07T14:02:00.000Z');assert.equal(dated[1].last_payment_date,null);assert.equal(dated[0].paid_orders_count,0);
 assert.equal(adminDate(null),'Brak danych');assert.match(adminDate('2026-12-07T14:02:00Z'),/15:02/);
 role='USER';assert.equal((await app.inject('/api/entities/Item')).json()[0].paid_orders_count,undefined);assert.equal((await app.inject('/api/entities/User?offset=1')).statusCode,403);
 assert.equal((await app.inject('/api/entities/User')).json()[0].listing_count,undefined);
 const calls=[];const all=await adminList({list:async(sort,limit,offset)=>{calls.push(offset);return Array.from({length:offset===0?500:12},(_,i)=>({id:offset+i}));}},'-created_date');
 assert.equal(all.length,512);assert.deepEqual(calls,[0,500]);
 console.log('PASS numeric/Polish sorting, complete pagination, server counts and admin-only access');
}finally{await app.close();}
