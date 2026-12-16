// Run with Node 22: node --env-file=.env --import tsx scripts/test-visibility.mjs
import assert from 'node:assert/strict';
import {prisma} from '../server/db.ts';
import {writeReview,withinLead,displayReview} from '../server/reviewTrust.ts';
import {scoreOffer} from '../server/visibility.ts';
import {buildServer} from '../server/index.ts';
import {matchesGift} from '../server/catalogSeo.ts';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const order={id:'one',buyerId:'buyer',item:{sellerId:'studio'},status:'DELIVERED',paymentStatus:'PAID'};
const payload={order_id:'one',role:'buyer_reviews_seller',rating:5,seller_email:'wrong@example.invalid'};
let duplicate=false;
const tx={$queryRaw:async()=>[{id:'one'}],order:{findUniqueOrThrow:async()=>order},
  userReview:{findFirst:async()=>duplicate,create:async({data})=>data},storedFile:{findFirst:async()=>null}};
prisma.$transaction=fn=>fn(tx);
const saved=await writeReview('buyer',payload);
assert.equal(saved.subjectId,'studio');
assert.equal((await writeReview('studio',{...payload,role:'seller_reviews_buyer'})).subjectId,'buyer');
assert.equal(displayReview({...saved,order,createdAt:new Date()}).verified,true);
assert.equal(displayReview({...saved,order:null,createdAt:new Date()}).verified,false);
await assert.rejects(writeReview('other',payload),{statusCode:403});
await assert.rejects(writeReview('buyer',{...payload,photo:'/api/media/c123456789012345678901234'}),{statusCode:400});
order.paymentStatus='PENDING';
await assert.rejects(writeReview('buyer',payload),{statusCode:403});
order.paymentStatus='PAID';order.status='SHIPPED';
await assert.rejects(writeReview('buyer',payload),{statusCode:403});
order.status='DELIVERED';duplicate=true;
await assert.rejects(writeReview('buyer',payload),{statusCode:409});
const fri=new Date('2026-12-11T12:00Z');
assert.equal(withinLead(fri,new Date('2026-12-14T20:00Z'),'1d'),true);
assert.equal(withinLead(fri,new Date('2026-12-15T12:00Z'),'1d'),false);
assert.equal(withinLead(fri,fri,'missing'),null);
assert.equal(matchesGift({category:'handmade',title:'Miłość',price:50},'na-walentynki'),true);
assert.equal(matchesGift({category:'handmade',title:'Wiersz',price:50.01},'do-50'),false);
assert.equal(scoreOffer({title:'Abc',description:'',workshop:null,images:[],subcategory:null}).score,0);

const app=await buildServer();
try{
  let role='USER';
  prisma.session.findUnique=async()=>({expiresAt:new Date(Date.now()+60000),user:{status:'ACTIVE',role}});
  prisma.item.findMany=async()=>[];
  prisma.$queryRaw=async()=>[];
  const get=()=>app.inject({method:'GET',url:'/api/admin/seo',cookies:{zreki_session:'fixture'}});
  assert.equal((await get()).statusCode,403);
  role='ADMIN';
  const admin=await get();
  assert.equal(admin.statusCode,200);assert.equal(admin.headers['cache-control'],'private, no-store');
  assert.deepEqual(admin.json().offers,[]);
}finally{await app.close();await prisma.$disconnect()}

const script=readFileSync('public/analytics/measurement.js','utf8');
for(const choice of ['denied','granted']){
  const element={append(){},addEventListener(){},setAttribute(){},querySelectorAll(){return []}};
  const location=new URL('https://dzikitarg.pl/prezenty/do-50-zl/?utm_source=pinterest&utm_medium=social&private=secret');
  const listeners={};
  const window={addEventListener:(name,fn)=>{listeners[name]=fn},dispatchEvent(){},dzikiCatalogPaths:new Set([location.pathname]),navigation:element};
  const document={currentScript:{dataset:{measurement:'G-TEST'}},createElement:()=>element,body:element,head:element,cookie:'',referrer:''};
  vm.runInNewContext(script,{window,document,location,Event,URL,URLSearchParams,localStorage:{getItem:()=>choice}});
  let waited=false;
  const event={preventDefault(){waited=true},detail:{transaction_id:'one',item_id:'abc',quantity:1,value:90,shipping:18.49,items:[{item_id:'abc',quantity:1,price:45},{item_id:'xyz',quantity:1,price:45}],proceed(){}}};
  listeners['dzikitarg:metric']({detail:{kind:'view_search_results',count:0}});
  listeners['dzikitarg:purchase'](event);
  listeners['dzikitarg:purchase'](event);
  assert.equal(waited,choice==='granted');
  if(choice==='denied') assert.equal(window.dataLayer,undefined);
  else {
    const purchases=window.dataLayer.filter(args=>args[1]==='purchase');
    assert.equal(purchases.length,1);
    const purchase = purchases[0][2];
    assert.equal(purchase.currency,'PLN');
    assert.equal(purchase.transaction_id,'one');
    assert.equal(purchase.value,90);
    assert.equal(purchase.shipping,18.49);
    assert.equal(purchase.items.reduce((sum, line) => sum + line.quantity * line.price, 0), purchase.value);
    assert.equal(purchase.items.length,2);
    assert.equal(purchases[0][2].event_callback,event.detail.proceed);
    assert(window.dataLayer.some(args=>args[1]==='view_search_results' && args[2].zero_results));
    assert.equal(window.dzikiLanding,'Pinterest');
    assert.ok(JSON.stringify(window.dataLayer).includes('utm_source=pinterest'));
    assert.ok(!JSON.stringify(window.dataLayer).includes('secret'));
  }
}
console.log('Visibility tests passed');
