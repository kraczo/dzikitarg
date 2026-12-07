import {randomUUID, createHash} from 'node:crypto';
import {mkdir, writeFile, rename, readdir, readFile, unlink} from 'node:fs/promises';
import path from 'node:path';
import type {FastifyInstance} from 'fastify';
import {prisma} from './db.js';
import {currentUser} from './auth.js';
import {getConfig} from './config.js';
import {measureUsage, priceVersion} from './aiUsagePricing.js';

type Receipt = ReturnType<typeof measureUsage> & {id:string; at:string; model:string; tier:string; status:string; images:number; version:string};
const directory = () => path.join(getConfig().STORAGE_ROOT, '.offer-ai', 'usage-outbox');
async function persist(r:Receipt) {
  await prisma.$executeRaw`INSERT INTO ai_usage_events
    (id,occurred_at,model,tier,status,image_count,input_tokens,output_tokens,cached_tokens,cache_write_tokens,cost_usd,price_version)
    VALUES (${r.id},${new Date(r.at)},${r.model},${r.tier},${r.status},${r.images},${r.input},${r.output},${r.cached},${r.writes},${r.cost}::numeric,${r.version})
    ON CONFLICT (id) DO NOTHING`;
}
// Atomic receipts survive DB outages/restarts. Replays cannot double-count a response.
export async function recordAiUsage(body:any, images:number, status:string) {
  const id = typeof body?.id === 'string' ? body.id : randomUUID();
  const receipt:Receipt = {...measureUsage(body), id, at:new Date().toISOString(),
    model:typeof body?.model === 'string' ? body.model : 'gpt-6-luna',
    tier:typeof body?.service_tier === 'string' ? body.service_tier : 'unknown', status, images, version:priceVersion};
  const dir=directory();await mkdir(dir,{recursive:true,mode:0o700});
  const file=path.join(dir,createHash('sha256').update(id).digest('hex')+'.json');
  const tmp=file+'.'+randomUUID();await writeFile(tmp,JSON.stringify(receipt),{mode:0o600});await rename(tmp,file);
  try {await persist(receipt);await unlink(file).catch(()=>{});} catch { /* Retry from the admin summary. */ }
}
export async function flushAiUsage() {
  const dir=directory();let files:string[];
  try {files=await readdir(dir);} catch(e) {if((e as NodeJS.ErrnoException).code==='ENOENT')return;throw e;}
  for(const name of files.filter(n=>/^[a-f0-9]{64}\.json$/.test(n))) {
    const file=path.join(dir,name);let raw:string;
    try {raw=await readFile(file,'utf8');}catch(e){if((e as NodeJS.ErrnoException).code==='ENOENT')continue;throw e;}
    await persist(JSON.parse(raw));await unlink(file).catch(()=>{});
  }
}
export function registerAiUsage(app:FastifyInstance) {
  app.get('/api/admin/ai-usage', async(request,reply)=>{
    reply.header('Cache-Control','private, no-store');
    const user=await currentUser(request);
    if(!user)return reply.code(401).send({error:'unauthorized'});
    if(user.role!=='ADMIN')return reply.code(403).send({error:'forbidden'});
    await flushAiUsage();
    return prisma.$transaction(async db=>{
      const metadata=await db.$queryRaw<{since:Date; sinceDay:string; today:string}[]>`SELECT started_at AS since, to_char(started_at AT TIME ZONE 'Europe/Warsaw','YYYY-MM-DD') AS "sinceDay", to_char(now() AT TIME ZONE 'Europe/Warsaw','YYYY-MM-DD') AS today FROM ai_usage_tracking WHERE id=1`;
      const rows=await db.$queryRaw<any[]>`SELECT to_char(occurred_at AT TIME ZONE 'Europe/Warsaw','YYYY-MM-DD') AS day,
        count(*)::int AS requests, sum(image_count)::int AS images,
        coalesce(sum(input_tokens),0)::float8 AS input, coalesce(sum(output_tokens),0)::float8 AS output,
        coalesce(sum(cached_tokens),0)::float8 AS cached, coalesce(sum(cache_write_tokens),0)::float8 AS writes,
        coalesce(sum(cost_usd),0)::float8 AS usd,
        count(*) FILTER (WHERE cost_usd IS NULL)::int AS unknown,
        count(*) FILTER (WHERE status<>'completed')::int AS failed
        FROM ai_usage_events
        WHERE occurred_at >= ((date_trunc('month',now() AT TIME ZONE 'Europe/Warsaw') - interval '11 months') AT TIME ZONE 'Europe/Warsaw')
        GROUP BY 1 ORDER BY 1 DESC`;
      return {since:metadata[0].since, sinceDay:metadata[0].sinceDay, today:metadata[0].today, days:rows,
        fx:{rate:4.1175,date:'2026-12-04'},priceVersion};
    },{isolationLevel:'RepeatableRead'});
  });
}
