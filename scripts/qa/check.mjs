// Public read-only checks. No cookies, authentication, analytics beacons or checkout submission.
import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { createHash } from 'node:crypto';
import { readFile, mkdir, writeFile, appendFile, readdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { performance } from 'node:perf_hooks';
const base='https://dzikitarg.pl';
const watch=process.argv.includes('--watch');
const state=join(homedir(),'.dzikitarg-qa');
const stamp=new Date().toISOString();
const result={stamp,errors:[],warnings:[]};
const check=(condition,label)=>{if(!condition)result.errors.push(label)};
const hash=buffer=>createHash('sha256').update(buffer).digest('hex');
const agent='DzikiTargQuality/1.0';
async function get(path) {
  const url=new URL(path,base);
  if(url.origin!==base)throw Error('Unexpected origin');
  const r=await fetch(url,{headers:{'user-agent':agent},redirect:'manual',signal:AbortSignal.timeout(12000)});
  if(r.status!==200)throw Error(url.pathname+' HTTP '+r.status);
  return r;
}
async function probe(){
  const start=performance.now();
  await lookup('dzikitarg.pl');
  result.dns=true;
  const r=await new Promise((resolve,reject)=>{
    const req=request(base+'/api/health',{headers:{'user-agent':agent},signal:AbortSignal.timeout(10000)},resolve);
    req.on('error',reject);
    req.end();
  });
  result.ttfbMs=Math.round(performance.now()-start);
  result.tlsUntil=r.socket.getPeerCertificate().valid_to;
  result.tlsDays=Math.floor((Date.parse(result.tlsUntil)-Date.now())/86400000);
  if(result.tlsDays<14)result.warnings.push('TLS <14d');
  if(result.ttfbMs>1500)result.warnings.push('slow health');
  let body='';
  for await (const chunk of r) body+=chunk;
  result.health=r.statusCode===200 && JSON.parse(body).status==='ok';
  check(result.health,'API health');
}
async function full(){
  const start=performance.now();
  const r=await get('/');
  result.homeTtfbMs=Math.round(performance.now()-start);
  if(result.homeTtfbMs>1500)result.warnings.push('slow homepage');
  const html=await r.text();
  check(r.headers.get('x-content-type-options')==='nosniff' && r.headers.has('strict-transport-security') && r.headers.has('x-frame-options'),'headers');
  check(html.includes('rel="canonical" href="'+base+'/"') && !html.includes('content="noindex'),'home index');
  for(const path of new Set(Array.from(html.matchAll(/(?:src|href)="(\/assets\/[\w.-]+\.(?:js|css))"/g),m=>m[1]))){
    const response=await get(path);
    const data=Buffer.from(await response.arrayBuffer());
    check(data.length>100 && !response.headers.get('content-type')?.includes('html'),'invalid '+path);
    if(watch)check(hash(data)===hash(await readFile('dist'+path)),'asset mismatch '+path);
    if(path.endsWith('.js')){
      result.bundle=path; result.jsBytes=data.length;
      result.compression=response.headers.get('content-encoding');
      check(['gzip','br','deflate','zstd'].includes(result.compression),'JS compression');
      if(data.length>1200000)result.warnings.push('Large initial JS');
      check(data.includes('dzikitarg:purchase') && !data.includes('jsxDEV'),'production JS or purchase');
    }else result.cssBytes=data.length;
  }
  check(result.bundle && result.cssBytes,'assets');
  check(html.includes('data-measurement="G-MKEBG77QQX"'),'GA4 ID');
  const measurement=await (await get('/analytics/measurement.js')).text();
  check(measurement.includes("gtag('event', 'purchase'") && measurement.includes("currency: 'PLN'"),'GA4 purchase');
  const robots=await (await get('/robots.txt')).text();
  check(/^User-agent:\s*\*\s+Allow:\s*\/\s*$/im.test(robots) && !/^Disallow:\s*\//im.test(robots) && robots.includes(base+'/sitemap.xml'),'robots');
  const map=await (await get('/sitemap.xml')).text();
  const products=new Set(Array.from(map.matchAll(/<loc>(https:\/\/dzikitarg\.pl\/produkt\/[^<]+)<\/loc>/g),m=>m[1]));
  result.products=products.size;
  const feed=await (await get('/google/produkty.xml')).text();
  const rows=feed.match(/<item>[\s\S]*?<\/item>/g)||[];
  const ids=new Set(), links=new Set();
  for(const row of rows){
    const field=key=>row.match(new RegExp('<g:'+key+'>([^<]+)</g:'+key+'>'))?.[1];
    const id=field('id'),link=field('link')?.split('?')[0];
    if(!id||ids.has(id)||!products.has(link)||!field('external_seller_id')||!field('image_link')||!/^\d+(?:\.\d+)? PLN$/.test(field('price')))result.invalidRows=(result.invalidRows||0)+1;
    ids.add(id);links.add(link);
  }
  result.feedRows=rows.length; result.feedProducts=links.size;
  check(products.size>0 && rows.length>0 && !result.invalidRows && feed.trim().endsWith('</rss>'),'feed or sitemap');
  if(links.size!==products.size)result.warnings.push('Check feed exclusions');
  if(links.size && !result.invalidRows){
    const page=await (await get([...links][0])).text();
    const graph=JSON.parse(page.match(/id="catalog-schema" type="application\/ld\+json">([^<]+)/)?.[1]||'[]');
    const product=graph.find(x=>x['@type']==='Product');
    check(product?.image?.length && product?.offers,'Product schema');
    if(product?.image?.[0]?.startsWith(base+'/api/media/')){
      const img=await get(product.image[0]+'?preview=card');
      result.cardBytes=(await img.arrayBuffer()).byteLength;
      check(img.headers.get('content-type')?.startsWith('image/') && result.cardBytes,'cover');
      if(result.cardBytes>180000)result.warnings.push('Large cover');
    }
  }
  for(const path of ['/koszyk','/Checkout']){
    const page=await (await get(path)).text();
    check(page.includes(result.bundle),'app '+path);
  }
}
try {
  await probe();
  if(watch){
    await mkdir(state,{mode:0o700,recursive:true});
    const files=['dist/dzikitarg.html','dist/analytics/measurement.js',...(await readdir('build/server')).filter(n=>n.endsWith('.js')).sort().map(n=>'build/server/'+n)];
    const version=createHash('sha256');
    for(const f of files)version.update(await readFile(f));
    result.release=version.digest('hex').slice(0,16);
    const key=stamp.slice(0,10)+' '+result.release;
    const marker=join(state,'verified');
    if(key!==await readFile(marker,'utf8').catch(()=>'')){
      await full();
      if(!result.errors.length)await writeFile(marker,key,{mode:0o600});
    }
  } else await full();
}catch(e){result.errors.push(e.message.slice(0,180))}
if(watch){
  await mkdir(state,{mode:0o700,recursive:true});
  await appendFile(join(state,stamp.slice(0,10)+'.jsonl'),JSON.stringify(result)+'\n',{mode:0o600});
  for(const name of await readdir(state)){
    if(/^\d{4}-\d\d-\d\d\.jsonl$/.test(name) && Date.parse(name.slice(0,10))<Date.now()-35*86400000)await unlink(join(state,name));
  }
}
console.log(JSON.stringify(result));
if(result.errors.length)process.exitCode=1;
