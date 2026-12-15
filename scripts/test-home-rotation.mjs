// node --import tsx scripts/test-home-rotation.mjs
import assert from 'node:assert/strict';
import { rotateStudios } from '../src/lib/discovery.js';
import { nextVisit } from '../src/components/storefront/homeRotation.js';

const works = (seller_id, count) => Array.from({length:count}, (_, i) => ({seller_id,id:seller_id+'-'+i}));
const ids = items => items.map(item => item.id);
assert.deepEqual(rotateStudios([], 9), []);
for (let size = 1; size <= 100; size++) {
  for (const list of [works('one', size), Array.from({length:size}, (_,i) => works(String(i),1)[0])]) {
    const first = new Set();
    for (let visit = 0; visit < size; visit++) first.add(rotateStudios(list,visit)[0].id);
    assert.equal(first.size,size);
    assert.deepEqual(rotateStudios(list,size),list);
  }
}
const catalog = [72,14,11,6,5,4,4,3,3,3,2,2,2,2,2,2,1,1,1,1,1,1,1,1,1,1,1,1]
  .flatMap((count,i) => works(String(i),count));
const original = ids(catalog);
const initial = rotateStudios(catalog);
assert.deepEqual(ids(initial.slice(0,3)), ['0-0','1-0','2-0']);
let last = [];
for (let visit = 0; visit < 80; visit++) {
  const page = rotateStudios(catalog,visit);
  const leading = ids(page.slice(0,8));
  assert(!leading.some(id => last.includes(id)));
  assert.equal(new Set(page.slice(0,20).map(item => item.seller_id)).size,20);
  assert.deepEqual(ids(page).sort(),[...original].sort());
  assert.deepEqual(page.slice(0,20).concat(rotateStudios(catalog,visit).slice(20,40)),page.slice(0,40));
  last = leading;
}
assert.deepEqual(ids(catalog),original);
const storage = new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:key=>storage.get(key) ?? null, setItem:(key,v)=>storage.set(key,v),
}});
assert.deepEqual([nextVisit(),nextVisit(),nextVisit()],[0,1,2]);
Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('disabled')}});
assert(Number.isSafeInteger(nextVisit()));
console.log('PASS home rotation: fair cycles, stable pagination, separate studios, fresh top eight, optional storage');
