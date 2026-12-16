import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cardImage } from '../src/lib/compressImage.js';

const root = await mkdtemp(join(tmpdir(), 'dt-cards-'));
process.env.STORAGE_ROOT = root;
process.env.NODE_ENV = 'test';
const { prisma } = await import('../server/db.ts');
const { buildServer } = await import('../server/index.ts');
const id = 'c012345678901234567890123';
const original = '/api/media/' + id;
const preview = cardImage(original);
assert.equal(preview, original + '?preview=card');
assert.equal(cardImage('https://example.org/a.png'), 'https://example.org/a.png');
const file = { id, isPrivate:false, storageKey:'source.jpg', mimeType:'image/jpeg' };
prisma.storedFile.findUnique = async () => file;
const app = await buildServer();
try {
  assert.equal((await app.inject('/api/auth/me')).statusCode,401);
  assert.deepEqual((await app.inject('/api/auth/me?optional=1')).json(),{user:null});
  await writeFile(join(root,file.storageKey),'source');
  assert.equal((await app.inject(preview)).body,'source');
  await mkdir(join(root,'.cards'));
  await writeFile(join(root,'.cards',id+'.webp'),'small');
  const response = await app.inject(preview);
  assert.equal(response.body,'small');
  assert.equal(response.headers['content-type'],'image/webp');
  assert.equal((await app.inject(original)).body,'source');
  file.isPrivate = true;
  assert.equal((await app.inject(preview)).statusCode,401);
  file.isPrivate = false;
  await rm(join(root,file.storageKey));
  assert.equal((await app.inject(preview)).statusCode,404);
  const counts = [];
  prisma.$executeRaw = async (_, ...args) => { counts.push(args); return 1; };
  await app.inject({url:preview, headers:{host:'dzikitarg.pl'}});
  assert.deepEqual(counts,[['http:api',404]]);
  console.log('Card previews, original, fallback, private and removed media passed');
} finally {
  await app.close();
  await rm(root,{recursive:true,force:true});
}
