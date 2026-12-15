// Run from the repository root with Node 22. Read or replace aggregate statistics only.
import {spawnSync} from 'node:child_process';
const write=process.argv[2]==='--publish';
if(!write && process.argv[2]!=='--read') throw Error('Use --read or --publish < report.json');
const code=`
import fs from 'node:fs';
import {join} from 'node:path';
import {reportSchema} from './build/server/visibility.js';
const target=join(process.env.STORAGE_ROOT,'.visibility.json');
const read=()=>reportSchema.parse(JSON.parse(fs.readFileSync(target,'utf8')));
if(${write}){
  const next=reportSchema.parse(JSON.parse(fs.readFileSync(0,'utf8')));
  for(const key of ['search','traffic']) if(next[key].to<next[key].from) throw Error('Bad dates');
  if(fs.existsSync(target)){
    const old=read();
    for(const key of Object.keys(old)) if((next[key].to||next[key].date)<(old[key].to||old[key].date)) throw Error('Older report');
    fs.copyFileSync(target,target+'.prev');
  }
  const tmp=target+'.'+process.pid;
  fs.writeFileSync(tmp,JSON.stringify(next),{mode:0o600,flag:'wx'});
  fs.renameSync(tmp,target);
}
console.log(JSON.stringify(read(),null,2));`;
const remote="cd ~/deployments/zreki-staging && umask 077 && node -r dotenv/config --input-type=module -e '"+code.replaceAll("'","'\\''")+"'";
const r=spawnSync('ssh',['-o','BatchMode=yes','mydevil',remote],{stdio:['inherit','inherit','inherit']});
process.exitCode=r.status??1;
