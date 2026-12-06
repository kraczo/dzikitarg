#!/usr/bin/env python3
import getpass, shlex, subprocess, sys
remote = '''import os,re,tempfile,sys
from pathlib import Path
p=Path.home()/'deployments/zreki-staging/.env'
key=sys.stdin.read().strip()
if not re.fullmatch(r'sk-[A-Za-z0-9_-]{20,}',key): raise SystemExit('Nieprawidłowy format klucza')
s=p.read_text(); updates={'OPENAI_API_KEY':key,'AI_FEATURE_ENABLED':'true'}
for k,v in updates.items():
 pattern=r'(?m)^'+k+r'=.*$'
 if re.search(pattern,s): s=re.sub(pattern,lambda _:k+'='+v,s)
 else: s=s.rstrip('\\n')+'\\n'+k+'='+v+'\\n'
fd,tmp=tempfile.mkstemp(dir=p.parent,prefix='.configure-');os.fchmod(fd,0o600)
with os.fdopen(fd,'w') as f: f.write(s)
os.replace(tmp,p)
'''
print('Dziki Targ · klucz zostanie zapisany na serwerze MyDevil. Przy wklejaniu pole pozostanie puste.')
key=getpass.getpass('Wklej klucz OpenAI i naciśnij Enter: ').strip()
if not key: sys.exit('Anulowano.')
subprocess.run(['ssh','mydevil','python3 -c '+shlex.quote(remote)],input=key,text=True,check=True)
subprocess.run(['ssh','mydevil','devil www restart kraczo.2ap.pl'],check=True)
print('Klucz zapisany. Możesz zamknąć okno.')

