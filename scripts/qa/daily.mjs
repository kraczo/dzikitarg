// Run from the repository root. Private local history, no GA credentials required.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
const history=join(homedir(),'.dzikitarg-reports');
const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(new Date());
mkdirSync(history,{mode:0o700,recursive:true});
const tmp=mkdtempSync(join(tmpdir(),'dt-lab-'));
const report={date,alerts:[]};
const json=path=>JSON.parse(readFileSync(path,'utf8'));
const previous=readdirSync(history).filter(n=>/^\d{4}-\d\d-\d\d\.json$/.test(n)&&n<date+'.json').sort().at(-1);
const last=previous ? json(join(history,previous)) : {};
report.previousDate=last.date;
function run(command,args,input,timeout=90000){
  const r=spawnSync(command,args,{input,encoding:'utf8',timeout,env:{...process.env,PATH:join(process.execPath,'..')+':'+process.env.PATH}});
  if(r.error || r.status!==0)throw Error('exit '+r.status);
  return r.stdout;
}
function step(key,fn){
  try{report[key]=fn()}catch(e){report.alerts.push(key+' unavailable: '+e.message.slice(0,100))}
}
try{
  step('public',()=>JSON.parse(run(process.execPath,['scripts/qa/check.mjs'])));
  step('server',()=>JSON.parse(run('ssh',['-o','BatchMode=yes','-o','ConnectTimeout=10','mydevil',
    'cd ~/deployments/zreki-staging && node -r dotenv/config --input-type=module'],readFileSync('scripts/qa/metrics.mjs'))));
  const disk=parseFloat(report.server?.disk?.replace(',','.'));
  if(disk>=90)report.alerts.push('Disk '+disk+'%');
  const probes=report.server?.last24h;
  if(probes && probes.samples<96)report.alerts.push('Incomplete 24h sample');
  if(probes && (probes.samples!==probes.healthOK || probes.failures.length))report.alerts.push('Failed checks');
  if(report.public?.tlsDays<14)report.alerts.push('TLS renewal');
  for(const mode of ['mobile','desktop']){
    step(mode,()=>{
      const output=join(tmp,mode+'.json');
      run(process.execPath,['scripts/qa/node_modules/lighthouse/cli/index.js','https://dzikitarg.pl/',
        '--chrome-flags=--headless=new --disable-extensions',...(mode==='desktop'?['--preset=desktop']:[]),
        '--only-categories=performance,accessibility,seo,best-practices','--quiet','--output=json','--output-path='+output]);
      const r=json(output);
      if(r.runtimeError || Object.values(r.categories).some(v=>v.score==null))throw Error('Invalid Lighthouse result');
      const scores=Object.fromEntries(Object.entries(r.categories).map(([k,v])=>[k,Math.round(v.score*100)]));
      for(const [k,v] of Object.entries(scores))if(v<90 || v<last[mode]?.[k]-5)report.alerts.push(mode+' '+k+' '+v);
      const n=k=>r.audits[k].numericValue;
      return {...scores,lcpMs:Math.round(n('largest-contentful-paint')),cls:n('cumulative-layout-shift'),tbtMs:Math.round(n('total-blocking-time')),bytes:n('total-byte-weight')};
    });
  }
  step('catalog',()=>{
    const file=join(tmp,'catalog.json');
    const r=spawnSync(process.execPath,['scripts/audit-catalog.mjs','--feed','--out',file],{timeout:600000});
    const {summary}=json(file);
    if(r.status!==0 || !summary.products || summary.products!==Number(report.server?.active?.offers) ||
      summary.excluded.length!==Number(report.server?.active?.pickup_only))report.alerts.push('Review catalog and feed');
    return summary;
  });
  const path=join(history,date+'.json');
  writeFileSync(path,JSON.stringify(report,null,2),{mode:0o600});
  console.log(path);
  console.log(JSON.stringify(report));
}finally{rmSync(tmp,{recursive:true,force:true})}
