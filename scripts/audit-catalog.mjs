// Read-only crawl of the HTML delivered by Dziki Targ. Node 20+, no account needed.
// node scripts/audit-catalog.mjs [--out /private/report.json] [--fixture /tmp/snapshot.json]
import { readFile,writeFile } from 'node:fs/promises';
import { setTimeout as pause } from 'node:timers/promises';
import {normalizeWords,shingles,similarCopy} from '../src/lib/catalogSimilarity.js';
const origin='https://dzikitarg.pl';
function option(key){const i=process.argv.indexOf(key);return i>0?process.argv[i+1]:null}
const data=option('--fixture')?JSON.parse(await readFile(option('--fixture'),'utf8')):null;
const unescape=s=>s.replace(/&(amp|quot|apos|gt|lt|#39);/g,(_,e)=>({amp:'&',quot:'"',apos:"'",gt:'>',lt:'<','#39':"'"}[e]));
async function get(path){
  if(data) return data[path] || {status:0,body:''};
  const url=new URL(path,origin);
  if(url.origin!==origin)throw Error('Unexpected origin');
  for(let n=0;n<3;n++) {
    await pause(760);
    try {
      const r=await fetch(url,{headers:{'user-agent':'DzikiTargCatalogAudit/1.0'},redirect:'manual',signal:AbortSignal.timeout(15000)});
      if(r.status===429 && n<2) {await pause(1000*Math.max(10,Number(r.headers.get('retry-after'))||60));continue}
      return {status:r.status,body:await r.text(),robots:r.headers.get('x-robots-tag')||'',location:r.headers.get('location')};
    } catch(e){if(n===2)throw e}
  }
}
const map=await get('/sitemap.xml');
const paths=Array.from(map.body.matchAll(/<loc>(.*?)<\/loc>/g),m=>new URL(unescape(m[1])));
if(map.status!==200 || !paths.length || paths.some(u=>u.origin!==origin))throw Error('Invalid sitemap');
const verifyFeed=process.argv.includes('--feed');
const prices=new Map();
const excluded=[];
let products=0;
if(verifyFeed){
  const feed=await get('/google/produkty.xml');
  if(feed.status!==200)throw Error('Feed unavailable');
  for(const [,row] of feed.body.matchAll(/<item>([\s\S]*?)<\/item>/g)){
    const link=unescape(row.match(/<g:link>([^<]+)<\/g:link>/)?.[1]||'');
    const price=Number(row.match(/<g:price>([\d.]+) PLN<\/g:price>/)?.[1]);
    if(!link.startsWith(origin+'/produkt/') || !(price>0) || prices.has(link))throw Error('Invalid or duplicate feed entry: '+link);
    prices.set(link,price);
  }
  if(!prices.size)throw Error('Empty feed');
}
const rows=prices.size;
const listed=new Set(paths.map(u=>u.pathname+u.search));
const queue=new Set(listed),pages=[],titles=new Map(),edges=new Map(),copies=[],similar=[];
for (const path of queue){
  const {status,body,robots,location}=await get(path);
  const title=unescape(body.match(/<title>([^<]*)<\/title>/i)?.[1]||'');
  const canonical=unescape(body.match(/rel="canonical" href="([^"]+)"/i)?.[1]||'');
  const headings=Array.from(body.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gis),m=>unescape(m[1].replace(/<[^>]*>/g,'')));
  const noindex=/noindex/i.test((robots||'')+(body.match(/<meta name="robots"[^>]+>/i)?.[0]||''));
  const flags=[];
  if(status!==200)flags.push('HTTP '+status);
  if(noindex)flags.push('noindex');
  if(canonical!==origin+path)flags.push('canonical');
  if(headings.length!==1 || !headings[0])flags.push('H1');
  if(!title)flags.push('title');
  if(!/<meta name="description" content="[^"]+"/i.test(body))flags.push('description');
  const key=normalizeWords(title);
  if(!titles.has(key)) titles.set(key,[]);
  titles.get(key).push(path);
  const schema=body.match(/id="catalog-schema" type="application\/ld\+json">([^<]+)</)?.[1];
  const detail=path.startsWith('/produkt/');
  if(detail && !schema)flags.push('Missing JSON-LD');
  if(schema)try{
    const product=JSON.parse(schema).find(s=>s['@type']==='Product');
    if(detail){
      const offers=[product?.offers].flat().filter(Boolean);
      if(!product?.name || !product?.image?.length || !product.description || product.url!==origin+path || !offers.length)flags.push('Incomplete Product');
      else products++;
      for(const offer of offers){
        if(offer['@type']!=='Offer' || !(Number(offer.price)>0) || offer.priceCurrency!=='PLN' || !offer.availability?.endsWith('/InStock'))flags.push('Offer');
        if(!verifyFeed)continue;
        if(!prices.has(offer.url))excluded.push(offer.url);
        else if(prices.get(offer.url)!==Number(offer.price))flags.push('Feed price');
        prices.delete(offer.url);
      }
    }
    if(product?.description) {
      const words=shingles(product.description);
      for(const row of copies)if(similarCopy(row.words,words))similar.push([row.path,path]);
      copies.push({path,words});
    }
  }catch{flags.push('JSON-LD')}
  const targets=new Set();
  for(const m of body.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)){
    const dest=new URL(unescape(m[1]),origin+path);
    if(dest.origin!==origin) continue;
    const target=dest.pathname+dest.search;
    if(/^\/\?strona=\d+$/.test(target) && queue.size<listed.size+100)queue.add(target);
    if(target===path)continue;
    if(!edges.has(target))edges.set(target,new Set());
    edges.get(target).add(path);
    targets.add(target);
  }
  pages.push({path,title,h1:headings[0],listed:listed.has(path),status,location,canonical,noindex,flags,links:[...targets]});
}
for(const p of pages){
  p.inbound=[...(edges.get(p.path)||[])];
  if(!p.inbound.length && p.path!=='/')p.flags.push('orphan');
  if(titles.get(normalizeWords(p.title)).length>1)p.flags.push('duplicate title');
}
const summary={listed:listed.size,duplicates:paths.length-listed.size,checked:pages.length,
  problems:pages.filter(p=>p.flags.length).map(p=>[p.path,p.flags]),outsideMap:[...edges.keys()].filter(p=>!queue.has(p)),
  products,...(verifyFeed?{feedRows:rows,excluded,unmatched:[...prices.keys()]}:{}),
  singleSource:pages.filter(p=>p.inbound.length===1).map(p=>p.path),similar};
console.log(JSON.stringify(summary,null,2));
if(option('--out'))await writeFile(option('--out'),JSON.stringify({time:new Date().toISOString(),summary,pages},null,2),{mode:0o600});
if(summary.problems.length || summary.duplicates || prices.size)process.exitCode=1;
