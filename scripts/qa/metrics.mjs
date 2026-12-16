// Feed to node on MyDevil via stdin. Return aggregate totals only.
import { Client } from 'pg';
import { readFile, readdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
const db=new Client({connectionString:process.env.DATABASE_URL});
const report={};
await db.connect();
try{
  await db.query('BEGIN READ ONLY');
  await db.query("SET LOCAL statement_timeout = '10s'");
  report.days=(await db.query(`
    WITH dates AS (SELECT (now() AT TIME ZONE 'Europe/Warsaw')::date - n AS d FROM generate_series(1,2) n),
    days AS (SELECT d, (d::timestamp AT TIME ZONE 'Europe/Warsaw') AT TIME ZONE 'UTC' lo,
      ((d+1)::timestamp AT TIME ZONE 'Europe/Warsaw') AT TIME ZONE 'UTC' hi FROM dates)
    SELECT to_char(d,'YYYY-MM-DD') AS day,
      (SELECT views FROM daily_page_views WHERE day=d) AS views,
      (SELECT visitors FROM daily_guest_counts WHERE day=d) AS guests,
      (SELECT count(*) FROM daily_user_activity WHERE day=d) AS active_accounts,
      (SELECT count(*) FROM users WHERE created_at>=lo AND created_at<hi) AS signups,
      (SELECT count(*) FROM items WHERE created_at>=lo AND created_at<hi) AS new_items,
      (SELECT count(*) FROM orders WHERE created_at>=lo AND created_at<hi) AS orders,
      (SELECT count(*) FROM orders WHERE created_at>=lo AND created_at<hi AND status='CANCELLED') AS cancelled,
      (SELECT coalesce(sum(amount),0) FROM orders WHERE created_at>=lo AND created_at<hi) AS ordered_goods_pln,
      (SELECT coalesce(sum(amount),0) FROM orders WHERE payment_confirmed_at>=lo AND payment_confirmed_at<hi AND payment_status='PAID') AS paid_goods_pln,
      (SELECT json_agg(json_build_array(source,status,hits)) FROM catalog_counts WHERE day=d AND (source LIKE 'http:%' OR source LIKE 'bot:%')) AS http_and_bots
    FROM days ORDER BY d DESC`)).rows;
  report.active=(await db.query(`SELECT count(*) AS offers,
    count(*) FILTER(WHERE coalesce(i.workshop->>'shipping_size',u.shipping_size)='pickup_only') AS pickup_only
    FROM items i JOIN users u ON i.seller_id=u.id WHERE i.status='AVAILABLE' AND i.type='LISTING' AND i.quantity>0 AND u.status='ACTIVE'`)).rows[0];
}finally{await db.end()}
const limits=execFileSync('devil',['info','limits'],{encoding:'utf8'}).replace(/\x1b\[[0-9;]*m/g,'');
report.disk=limits.match(/Powierzchnia:.*?([\d.,]+%.*)/)?.[1]||null;
const state=join(homedir(),'.dzikitarg-qa');
const rows=[];
for(const name of (await readdir(state)).filter(n=>/^\d{4}-\d\d-\d\d\.jsonl$/.test(n)).sort().slice(-3)){
  const lines=await readFile(join(state,name),'utf8');
  for(const line of lines.trim().split('\n').filter(Boolean))rows.push(JSON.parse(line));
}
const recent=rows.filter(r=>Date.parse(r.stamp)>Date.now()-86400000);
const times=recent.map(r=>r.ttfbMs).filter(Number.isFinite).sort((a,b)=>a-b);
report.last24h={samples:recent.length,first:recent[0]?.stamp,last:recent.at(-1)?.stamp,
  healthOK:recent.filter(r=>r.health).length,p95Ms:times[Math.ceil(times.length*.95)-1],
  failures:recent.filter(r=>r.errors.length).slice(-5),latestFull:rows.filter(r=>r.bundle).at(-1)};
console.log(JSON.stringify(report,null,2));
