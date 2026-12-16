// Run on the operator's machine. Inputs are public cover images and legacy avatars only.
import sharp from 'sharp';
import { mkdir, writeFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';
const out = process.argv[2];
if (!out) throw Error('Provide a private output directory');
await mkdir(out, { recursive:true, mode:0o700 });
const origin = 'https://dzikitarg.pl';
async function download(url, max, hosts) {
  for (let hop=0; hop<3; hop++) {
    if (!hosts.includes(new URL(url).origin)) throw Error('Unexpected image host');
    const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(30000)});
    if (r.status>=300 && r.status<400 && r.headers.has('location')) {
      await r.body?.cancel();
      url=new URL(r.headers.get('location'),url).href;
      continue;
    }
    if (!r.ok || Number(r.headers.get('content-length'))>max) throw Error('HTTP '+r.status+' or size limit');
    const chunks=[];
    let size=0;
    for await(const part of r.body){
      size+=part.length;
      if(size>max)throw Error('Size limit');
      chunks.push(part);
    }
    return Buffer.concat(chunks);
  }
  throw Error('Too many redirects');
}
const local=url=>download(origin+url,12*1024*1024,[origin]);
const users=JSON.parse(await local('/api/entities/User?limit=1000'));
const icons={};
for(const url of new Set(users.map(u=>u.avatar_url).filter(u=>/^https:\/\/(base44\.app\/api\/apps\/\w+\/files\/mp|media\.base44\.com\/images)\/public\/[\w./-]+$/.test(u)))) {
  const raw=await download(url,50*1024*1024,['https://base44.app','https://media.base44.com']);
  const small=await sharp(raw,{limitInputPixels:64000000}).rotate().resize(96,96,{fit:'cover'}).webp({quality:82}).toBuffer();
  icons[url]='data:image/webp;base64,'+small.toString('base64');
  console.log('Icon',raw.length,small.length);
}
await writeFile(join(out,'icons.json'), JSON.stringify(icons),{mode:0o600});
const feed=String(await local('/google/produkty.xml'));
const ids=new Set(Array.from(feed.matchAll(/<g:image_link>https:\/\/dzikitarg\.pl\/api\/media\/(c[a-z0-9]+)<\/g:image_link>/g), m=>m[1]));
if(!ids.size)throw Error('No covers found');
let saved=0, failed=0;
for(const id of ids){
  const file=join(out,id+'.webp');
  if(await stat(file).catch(()=>null))continue;
  await pause(450);
  try{
    const raw=await local('/api/media/'+id);
    const small=await sharp(raw,{limitInputPixels:64000000}).rotate().resize(560,560,{fit:'inside',withoutEnlargement:true}).webp({quality:80}).toBuffer();
    if(small.length < raw.length*.9){
      await writeFile(file,small,{mode:0o600});
      saved++;
    }
  } catch(e){console.error(id,e.message);failed++}
}
console.log({covers:ids.size,saved,failed});
if(failed) process.exitCode=1;
