import type {FastifyInstance} from 'fastify';
import {Prisma} from '@prisma/client';
import {z} from 'zod';
import {prisma} from './db.js';
import {currentUser} from './auth.js';
const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(v+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===v;});
const filters=z.object({from:day.optional(),to:day.optional(),q:z.string().trim().max(120).default(''),status:z.enum(['PENDING','CONFIRMED','SHIPPED','DELIVERED','CANCELLED']).optional(),payment:z.enum(['PENDING','PAID','FAILED','REFUNDED']).optional(),sort:z.enum(['-created_date','created_date','name','-name']).default('-created_date'),page:z.coerce.number().int().min(1).max(100000).default(1)}).refine(v=>!v.from||!v.to||v.from<=v.to);
export function registerAdminOrders(app:FastifyInstance){
 app.get('/api/admin/orders',async(request,reply)=>{
  reply.header('Cache-Control','private, no-store');
  const user=await currentUser(request);
  if(!user)return reply.code(401).send({error:'unauthorized'});
  if(user.role!=='ADMIN')return reply.code(403).send({error:'forbidden'});
  const parsed=filters.safeParse(request.query);
  if(!parsed.success)return reply.code(400).send({error:'invalid_filters'});
  const f=parsed.data,clauses=[Prisma.sql`TRUE`];
  if(f.from)clauses.push(Prisma.sql`o.created_at >= ${f.from}::date`);
  if(f.to)clauses.push(Prisma.sql`o.created_at < ${f.to}::date + interval '1 day'`);
  if(f.status)clauses.push(Prisma.sql`o.status::text=${f.status}`);
  if(f.payment)clauses.push(Prisma.sql`o.payment_status::text=${f.payment}`);
  if(f.q){const term='%'+f.q.replace(/[\\%_]/g,'\\$&')+'%';clauses.push(Prisma.sql`concat_ws(' ',o.id,o.legacy_id,i.title,o.buyer_name,b.full_name,b.email,o.guest_email,s.full_name,s.email) ILIKE ${term}`);}
  const ordering = {'-created_date':Prisma.sql`o.created_at DESC,o.id DESC`,'created_date':Prisma.sql`o.created_at ASC,o.id ASC`,'name':Prisma.sql`i.title ASC,o.id ASC`,'-name':Prisma.sql`i.title DESC,o.id DESC`};
  const base=Prisma.sql`FROM orders o JOIN items i ON i.id=o.item_id LEFT JOIN users b ON b.id=o.buyer_id JOIN users s ON s.id=i.seller_id WHERE ${Prisma.join(clauses,' AND ')}`;
  return prisma.$transaction(async db=>{
   const summary=await db.$queryRaw<any[]>(Prisma.sql`SELECT count(*)::int AS count,count(*) FILTER(WHERE o.payment_status='PAID')::int AS paid,count(*) FILTER(WHERE o.status='CANCELLED')::int AS cancelled,coalesce(sum(o.amount),0)::text AS products,coalesce(sum(o.total_amount),0)::text AS total,coalesce(sum(o.total_amount) FILTER(WHERE o.payment_status='PAID'),0)::text AS paid_total ${base}`);
   const orders=await db.$queryRaw<any[]>(Prisma.sql`SELECT coalesce(o.legacy_id,o.id) AS id,o.created_at::text AS created_at,o.payment_confirmed_at::text AS paid_at,o.status,o.payment_status,o.payment_method,coalesce(jsonb_array_length(o.basket),o.quantity) AS quantity,o.variant_size,o.amount::text,o.shipping_cost::text,o.total_amount::text,coalesce((select string_agg(line->>'title',', ') from jsonb_array_elements(o.basket) line),i.title) AS title,coalesce(i.legacy_id,i.id) AS item_id,i.images[1] AS image,coalesce(nullif(o.buyer_name,''),b.full_name,'Gość') AS buyer_name,coalesce(b.email,o.guest_email) AS buyer_email,s.full_name AS seller_name,s.email AS seller_email ${base} ORDER BY ${ordering[f.sort]} LIMIT 25 OFFSET ${(f.page-1)*25}`);
   return {summary:summary[0],orders,page:f.page,pageSize:25};
  },{isolationLevel:'RepeatableRead'});
 });
}
