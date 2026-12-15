import assert from 'node:assert/strict';
import { mock } from 'node:test';
import { createHash, randomUUID } from 'node:crypto';
import mail from 'nodemailer';
import { searchTest, gifts } from '../src/lib/discovery.js';
import { parcels } from '../src/lib/basket.js';
const db = new URL(process.env.DATABASE_URL);
assert(['localhost', '127.0.0.1'].includes(db.hostname) && db.pathname === '/fee_verification');
Object.assign(process.env, {
  NODE_ENV: 'test',
  LOG_LEVEL: 'fatal',
  SMTP_HOST: 'test.invalid',
  SMTP_FROM: 'shop@example.invalid',
  STRIPE_SECRET_KEY: '',
  STRIPE_WEBHOOK_SECRET: '',
});
mock.method(mail, 'createTransport', () => ({ sendMail: async () => ({}) }));
const { prisma } = await import('../server/db.ts');
const { buildServer } = await import('../server/index.ts');
const { encryptProfileValue } = await import('../server/privateProfile.ts');
const app = await buildServer();
const uid = randomUUID();
const person = async (label) =>
  prisma.user.create({
    data: {
      email: label + uid + '@example.invalid',
      fullName: label,
      ...(label === 'Maker' ? { legacyId: 's' + uid, blikNumberCiphertext: encryptProfileValue('500000000') } : {}),
    },
  });
async function session(u) {
  const token = randomUUID();
  await prisma.session.create({
    data: {
      userId: u.id,
      tokenHash: createHash('sha256').update(token).digest('hex'),
      expiresAt: new Date(Date.now() + 3600000),
    },
  });
  const csrf = await app.inject('/api/csrf');
  return {
    cookie: 'zreki_session=' + token + '; ' + csrf.headers['set-cookie'].split(';')[0],
    'csrf-token': csrf.json().csrfToken,
  };
}
const call = (url, headers, payload, method = payload ? 'POST' : 'GET') =>
  app.inject({ method, url, headers, payload });
const get = async (name, headers, filter = {}) =>
  (
    await call('/api/entities/' + name + '?limit=1000&filter=' + encodeURIComponent(JSON.stringify(filter)), headers)
  ).json();
try {
  for (const url of ['/koszyk', '/koszyk/']) {
    const page = await app.inject({ url, headers: { host: 'dzikitarg.pl' } });
    assert.equal(page.statusCode, 200);
    assert.match(page.headers['x-robots-tag'], /noindex/);
  }
  const maker = await person('Maker'),
    buyer = await person('Buyer'),
    other = await person('Other');
  const s = await session(maker),
    b = await session(buyer);
  const product = (title, owner = maker, limit = 3) =>
    prisma.item.create({
      data: {
        title,
        sellerId: owner.id,
        price: 45,
        category: 'handmade',
        subcategory: 'handmade_ceramics_mug',
        workshop: { mode: 'ready', time: '2d', bundleLimit: limit },
      },
    });
  const first = await product('Kubek miodowy'),
    second = await product('Filiżanka z uchem'),
    foreign = await product('Kubek błękitny', other);
  const items = await get('Item', {}, { created_by: 'u_' + maker.legacyId });

  assert.equal(items.length, 2);
  for (const q of ['kubki', 'kubek do 100 zł', 'filizanka', 'filiżanka', 'filiznaka', 'prezent dla mamy'])
    assert(items.some(searchTest(q)), q);
  assert(!items.some(searchTest('kubek do 40 zł')));
  assert.equal(gifts(items, { delivery: true, budget: 50 }).length, 0);
  assert.equal(parcels(items), 1);
  const ref = 'u_' + maker.legacyId;
  assert.equal((await get('User', b, { id: maker.legacyId }))[0].email, ref);
  assert.equal((await get('User', s, { id: maker.legacyId }))[0].email, maker.email);
  assert.equal((await get('User', {}, { email: maker.email })).length, 0);
  assert.equal((await call('/api/entities/UserFollow', b, { followed_email: ref })).json().followed_email, ref);
  assert.deepEqual(await get('UserFollow', {}, { followed_email: ref }), [{ followed_email: ref, count: 1 }]);
  await call('/api/entities/Favorite', b, { item_id: first.id });
  assert.deepEqual(await get('Favorite', {}, { item_id: first.id }), [{ item_id: first.id, count: 1 }]);
  assert.equal((await get('Favorite', s, { user_email: buyer.email })).length, 0);
  assert.equal((await call('/api/workshop/performance?days=7', {})).statusCode, 401);
  const watch = { price: true, followed: true, similar: true, searches: ['kubek'] };
  assert.equal((await call('/api/workshop/watch', b, watch)).json().prices[first.id], 45);
  assert.equal((await call('/api/workshop/watch', s)).json().searches.length, 0);
  assert.equal((await call('/api/studio-metrics', b, { kind: 'view_item', id: first.id })).statusCode, 204);
  const series = [
    { title: 'Misa czerwona', price: 70, image: 'a' },
    { title: 'Misa biała', price: 60, image: 'b' },
  ];
  const params = {
    title: 'Misa czerwona',
    price: 70,
    images: ['a', 'b'],
    type: 'listing',
    category: 'handmade',
    workshop: { mode: 'ready', time: '2d', care: '', packing: '', repeat: false },
    series,
  };
  assert.equal((await call('/api/entities/Item', s, params)).statusCode, 201);
  assert.equal(await prisma.item.count({ where: { sellerId: maker.id, title: { startsWith: 'Misa' } } }), 2);
  assert.equal((await call('/api/entities/Item', s, { ...params, images: ['a'] })).statusCode, 409);
  assert.equal((await call('/api/entities/Favorite', b, { item_id: second.id })).statusCode, 201);
  assert.equal((await call('/api/workshop/watch', b)).json().prices[second.id], 45);
  const payload = {
    item_id: first.id,
    extras: [{ id: second.id }],
    quantity: 1,
    checkout_key: randomUUID(),
    shipping_method: 'paczkomat',
    paczkomat_id: 'TEST',
    total_grosz: 10849,
    payment_method: 'blik',
  };
  const buy = (data) => call('/api/entities/Order', b, { ...payload, ...data });
  for (const bad of [
    { total_grosz: 1 },
    { quantity: 2 },
    { extras: [{ id: foreign.id }] },
    { extras: [{ id: first.id }] },
  ])
    assert.equal((await buy(bad)).statusCode, 409);
  const receipt = await buy({});
  assert.equal(receipt.statusCode, 201, receipt.body);
  const order = receipt.json();
  assert(Date.parse(order.reservation_due_at) > Date.now() + 71 * 3600000);
  assert.equal(order.seller_email, ref);
  assert.equal((await get('Item', {}, { id: second.id }))[0].sale_stage, 'awaiting_payment');
  assert.equal(order.amount, 90);
  assert.equal(order.parcels, 1);
  assert.equal(order.basket.length, 2);
  assert.equal((await buy({})).json().id, order.id);
  assert.equal((await buy({ extras: [] })).statusCode, 409);
  const change = (data) => call('/api/entities/Order/' + order.id, s, data, 'PATCH');
  assert.equal((await change({ remind: true })).statusCode, 409);
  await prisma.order.update({
    where: { id: order.id },
    data: { createdAt: new Date(Date.now() - 2 * 86400000), reservationDueAt: new Date(Date.now() + 86400000) },
  });
  assert.equal((await change({ remind: true })).statusCode, 200);
  assert.equal((await change({ remind: true })).statusCode, 409);
  const stats = (await call('/api/workshop/performance?days=7', s)).json();
  assert.equal(stats.top[0].views, 1);
  assert.equal(
    stats.series.reduce((n, d) => n + d.orders, 0),
    1,
  );
  for (let i = 0; i < 2; i++) assert.equal((await change({ status: 'cancelled' })).statusCode, 200);
  for (const item of [first, second])
    assert.equal((await prisma.item.findUnique({ where: { id: item.id } })).quantity, 1);
  const single = await product('Osobna paczka', maker, 1);
  const pet = await product('Zawieszka do obroży');
  const rule = { required: true, prompt: 'Imię na zawieszce', limit: 12 };
  const details = { ...pet.workshop, repeat:false, care:'', packing:'', personalization:rule };
  const updatePet = workshop => call('/api/entities/Item/' + pet.id, s,
    { workshop, subcategory:'handmade_home_pets' }, 'PATCH');
  assert.equal((await updatePet({...details, personalization:{...rule,limit:501}})).statusCode,400);
  const updated = await updatePet(details);
  assert.equal(updated.statusCode,200,updated.body);
  assert.deepEqual(updated.json().workshop.personalization,rule);
  const path = '/dom-i-dekoracje/zwierzeta/';
  const category = await app.inject({url:path,headers:{host:'dzikitarg.pl'}});
  assert.equal(category.statusCode,200);
  assert.match(category.body,/Zawieszka do obroży/);
  const note = 'Łatka\n♡';
  const gift = { ...payload, checkout_key:randomUUID(), personalization:'Dla Oli',
    extras:[{id:pet.id,personalization:note}] };
  assert.equal((await buy(gift)).statusCode,409);
  const optional = {...details,personalization:{...rule,required:false,prompt:'Dedykacja'}};
  assert.equal((await call('/api/entities/Item/'+first.id,s,{workshop:optional},'PATCH')).statusCode,200);
  for(const value of [undefined, '   ', '1234567890123']) {
    const bad=await buy({...gift,extras:[{id:pet.id,personalization:value}]});
    assert.equal(bad.statusCode,409);
    assert.equal(bad.json().message ?? bad.json().error,'personalization_changed');
  }
  const made = await buy(gift);
  assert.equal(made.statusCode,201,made.body);
  assert.equal(made.json().basket[1].personalization,note);
  assert.equal((await buy({...gift,personalization:'Zmiana'})).statusCode,409);
  assert.equal((await buy({...gift,extras:[{id:pet.id,personalization:'Zmiana'}]})).statusCode,409);
  assert.equal((await buy(gift)).json().id,made.json().id);
  for(const viewer of [s,b]){
    const [saved]=await get('Order',viewer,{id:made.json().id});
    assert.equal(saved.basket[0].personalization,'Dla Oli');
    assert.equal(saved.basket[1].prompt,rule.prompt);
  }
  for(const viewer of [{},await session(other)]) {
    assert(!JSON.stringify(await get('Order',viewer,{id:made.json().id})).includes('Dla Oli'));
  }
  assert(!JSON.stringify(await get('Item',{}, {id:first.id})).includes('Dla Oli'));
  assert.equal((await call('/api/entities/Order/'+made.json().id,s,{status:'cancelled'},'PATCH')).statusCode,200);
  await prisma.item.update({where:{id:pet.id},data:{quantity:2}});
  const direct = {...payload,checkout_key:randomUUID(),item_id:pet.id,quantity:2,extras:[],total_grosz:12698};
  assert.equal((await buy(direct)).statusCode,409);
  const two = await buy({...direct,personalization:note});
  assert.equal(two.statusCode,201,two.body);
  assert.equal(two.json().basket[0].quantity,2);
  assert.equal(two.json().parcels,2);
  assert.equal((await call('/api/entities/Order/'+two.json().id,s,{status:'cancelled'},'PATCH')).statusCode,200);
  assert.equal((await prisma.item.findUnique({where:{id:pet.id}})).quantity,2);
  const guest = {
    ...payload,
    extras: [{ id: single.id }],
    buyer_email: 'guest@example.invalid',
    buyer_name: 'Gość testowy',
    personalization: 'Dla Ewy',
    buyer_phone: '500000000',
    terms_accepted: true,
    checkout_key: randomUUID(),
    total_grosz: 12698,
  };
  const gr = await call('/api/orders/guest', b, guest);
  assert.equal(gr.statusCode, 201, gr.body);
  assert.equal(gr.json().parcels, 2);
  assert.equal(gr.json().basket[0].personalization,'Dla Ewy');
  console.log('Passed: personalizacja, prywatność zamówień i Zwierzęta');
  console.log(
    'Passed: search, gifts, batch, private profiles, follows, favorites, opt-in, metrics, cart, totals, separate parcels, guest, replay, reminders, cancellation.',
  );
} finally {
  await app.close();
  await prisma.$disconnect();
  mock.restoreAll();
}
