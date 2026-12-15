import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { z } from 'zod';
import { getConfig } from './config.js';
import { prisma } from './db.js';
import { publicListing, productUrl } from './publicCatalog.js';

const count=z.number().int().nonnegative();
const day=z.string().date();
const label=z.string().trim().min(1).max(170).regex(/^[^@<>\r\n]+$/);
const period={from:day,to:day};
export const reportSchema=z.object({
  search:z.object({...period,clicks:count,impressions:count,position:z.number().nonnegative(),aiClicks:count.nullable(),aiViews:count.nullable(),
    queries:z.array(z.tuple([label,count,count,z.number().nonnegative()])).max(50)}).strict(),
  index:z.object({date:day,indexed:count,excluded:count}).strict(),
  sitemap:z.object({date:day,discovered:count}).strict(),
  traffic:z.object({...period,channels:z.array(z.tuple([label,count,count,count,z.number().nonnegative()])).max(40)}).strict(),
  research:z.object({date:day,comparisons:z.array(z.tuple([label,z.string().regex(/^https:\/\/[a-z\d.-]+\/[a-z\d_./%-]*$/i),label])).max(20),
    actions:z.array(label).max(10)}).strict()
}).strict();

export async function recordVisit(source:string,status:number) {
  await prisma.$executeRaw`INSERT INTO catalog_counts(day,source,status)
    VALUES ((now() AT TIME ZONE 'Europe/Warsaw')::date,${source},${status})
    ON CONFLICT(day,source,status) DO UPDATE SET hits=catalog_counts.hits+1`;
}
import { scoreOffer } from './offerQuality.js';
export {scoreOffer};
export async function visibilityReport(){
  const [file,items,counts]=await Promise.all([
    readFile(join(getConfig().STORAGE_ROOT,'.visibility.json'),'utf8').then(s=>reportSchema.parse(JSON.parse(s))).catch(()=>null),
    prisma.item.findMany({where:publicListing,select:{id:true,legacyId:true,title:true,description:true,workshop:true,subcategory:true,images:true}}),
    prisma.$queryRaw<{source:string;hits:number;errors:number;since:string}[]>`
    SELECT source,sum(hits)::int AS hits,coalesce(sum(hits) FILTER(WHERE status>=400),0)::int AS errors,
      to_char(min(day),'YYYY-MM-DD') AS since FROM catalog_counts
    WHERE day>=(now() AT TIME ZONE 'Europe/Warsaw')::date-27 GROUP BY source ORDER BY hits DESC`
  ]);
  return {report:file,counts,offers:items.map(item=>({path:productUrl(item),title:item.title,...scoreOffer(item)}))
    .sort((a,b)=>a.score-b.score || a.title.localeCompare(b.title,'pl'))};
}
