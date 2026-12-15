import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { mock } from 'node:test';
import Stripe from 'stripe';
import nodemailer from 'nodemailer';

// Only run against a disposable, migrated local database.
const url = new URL(process.env.DATABASE_URL);
assert(['localhost', '127.0.0.1'].includes(url.hostname) && url.pathname === '/fee_verification');
Object.assign(process.env, {
  NODE_ENV: 'test',
  MARKETPLACE_FEES_READY: 'true',
  STRIPE_SECRET_KEY: 'sk_test_mock',
  STRIPE_WEBHOOK_SECRET: 'whsec_mock',
  SMTP_HOST: 'test.invalid',
  SMTP_FROM: 'test@example.invalid',
  SMTP_USER: 'mock',
  SMTP_PASSWORD: 'mock',
  LOG_LEVEL: 'fatal',
});
const { prisma } = await import('../server/db.ts');
const { buildServer } = await import('../server/index.ts');
const { feesApply, platformFee } = await import('../server/tariff.ts');
const app = await buildServer();
mock.method(nodemailer, 'createTransport', () => ({ sendMail: async () => ({}) }));
const start = Date.parse('2026-12-31T23:00:00Z');
const sessions = [];
const connected = {
  id: 'acct_mock_' + randomUUID(),
  details_submitted: true,
  charges_enabled: true,
  payouts_enabled: true,
  capabilities: { card_payments: 'active', blik_payments: 'active', transfers: 'active' },
};
mock.method(Stripe.StripeResource.prototype, '_makeRequest', async (method, path, data) => {
  if (path.includes('/v1/accounts')) return connected;
  if (method === 'GET') {
    const id = path.split('/').pop();
    assert(sessions.some((session) => session.id === id));
    return { id, status: 'open', url: 'https://checkout.stripe.test/' + id };
  }
  assert.equal(path, '/v1/checkout/sessions');
  const id = 'cs_test_' + randomUUID();
  sessions.push({ id, data });
  return { id, url: 'https://checkout.stripe.test/' + id };
});
async function event(session, type = 'checkout.session.completed') {
  const payload = JSON.stringify({ id: 'evt_' + randomUUID(), type, data: { object: session } });
  const signature = Stripe.webhooks.generateTestHeaderString({
    payload,
    secret: process.env.STRIPE_WEBHOOK_SECRET,
  });
  const response = await app.inject({
    method: 'POST',
    url: '/api/payments/webhook',
    headers: { 'stripe-signature': signature, 'content-type': 'application/json' },
    payload,
  });
  assert.equal(response.statusCode, 200, response.body);
}
try {
  process.env.MARKETPLACE_FEES_READY='false';
  assert(!feesApply(new Date(start)));
  process.env.MARKETPLACE_FEES_READY='true';
  delete process.env.STRIPE_WEBHOOK_SECRET;
  assert(!feesApply(new Date(start)));
  process.env.STRIPE_WEBHOOK_SECRET='whsec_mock';
  assert(!feesApply(new Date(start - 1)) && feesApply(new Date(start)));
  assert.equal(platformFee(9999, 600), 600);
  mock.timers.enable({ apis: ['Date'], now: start - 1 });
  const seller = await prisma.user.create({ data: { email: randomUUID() + '@example.invalid' } });
  const token = randomUUID();
  await prisma.session.create({
    data: {
      userId: seller.id,
      tokenHash: createHash('sha256').update(token).digest('hex'),
      expiresAt: new Date(start + 86400000),
    },
  });
  const csrf = await app.inject('/api/csrf');
  const headers = {
    cookie: 'zreki_session=' + token + '; ' + csrf.headers['set-cookie'].split(';')[0],
    'csrf-token': csrf.json().csrfToken,
  };
  const post = (url, payload) => app.inject({ method: 'POST', url, headers, payload });
  const itemData = { title: 'Praca', price: 100 };
  const publish = (choice) => post('/api/entities/Item', { ...itemData, billing_choice: choice });
  const december = await publish();
  assert.equal(december.statusCode, 201, december.body);
  const promote = (amount) =>
    post('/api/payments/checkout', {
      kind: 'promote',
      item_id: december.json().id,
      expected_grosz: amount,
      immediate: true,
    });
  assert.equal((await promote(0)).json().free, true);
  assert.equal(sessions.length, 0);
  const singleInput = { kind: 'single', expected_grosz: 390, expected_credits: 1, immediate: true };
  const packInput = { kind: 'pack', expected_grosz: 2900, expected_credits: 10, immediate: true };
  assert.equal((await post('/api/payments/checkout', singleInput)).statusCode, 409);
  assert.equal((await post('/api/payments/checkout', packInput)).statusCode, 409);
  assert.equal(sessions.length, 0);
  mock.timers.setTime(start);
  const config = (await app.inject('/api/payments/config')).json();
  assert.deepEqual(config.single, { amount: 390, credits: 1 });
  assert.deepEqual(config.pack, { amount: 2900, credits: 10 });
  assert.equal(config.commissionBps, 900);
  assert.equal((await promote(0)).statusCode, 409);
  for (let i = 0; i < 19; i++) assert.equal((await publish()).statusCode, 201);
  assert.deepEqual((await Promise.all([publish(), publish()])).map((r) => r.statusCode).sort(), [201, 409]);
  const single = await post('/api/payments/checkout', singleInput);
  assert.equal(single.statusCode, 200, single.body);
  assert.equal(sessions.at(-1).data.line_items[0].price_data.unit_amount, 390);
  await event({
    id: sessions.at(-1).id,
    currency: 'pln',
    amount_total: 390,
    payment_status: 'paid',
    metadata: sessions.at(-1).data.metadata,
  });
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: seller.id } })).listingCredits, 1);
  assert.equal((await publish('credit')).statusCode, 201);
  const pack = await post('/api/payments/checkout', packInput);
  assert.equal(pack.statusCode, 200, pack.body);
  assert.equal(sessions.at(-1).data.line_items[0].price_data.unit_amount, 2900);
  const repeat = await post('/api/payments/checkout', packInput);
  assert.equal(repeat.json().url, pack.json().url);
  const receipt = {
    id: sessions.at(-1).id,
    currency: 'pln',
    amount_total: 2900,
    payment_status: 'paid',
    metadata: sessions.at(-1).data.metadata,
  };
  await Promise.all([event(receipt), event(receipt)]);
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: seller.id } })).listingCredits, 10);
  assert.equal((await publish('credit')).statusCode, 201);
  assert.equal((await promote(2700)).statusCode, 200);
  assert.equal(sessions.at(-1).data.line_items[0].price_data.unit_amount, 2700);
  const previous = await prisma.item.findUniqueOrThrow({ where: { id: december.json().id } });
  const promotion = {
    id: sessions.at(-1).id,
    currency: 'pln',
    amount_total: 2700,
    payment_status: 'paid',
    metadata: sessions.at(-1).data.metadata,
  };
  await Promise.all([event(promotion), event(promotion)]);
  assert.equal(
    (await prisma.item.findUniqueOrThrow({ where: { id: previous.id } })).promotedUntil.getTime(),
    previous.promotedUntil.getTime() + 120 * 3600000,
  );
  const portfolio = await post('/api/payments/checkout', {
    kind: 'portfolio',
    expected_grosz: 2900,
    immediate: true,
  });
  assert.equal(portfolio.statusCode, 200);
  const activation = {
    id: sessions.at(-1).id,
    currency: 'pln',
    amount_total: 2900,
    payment_status: 'unpaid',
    metadata: sessions.at(-1).data.metadata,
  };
  await event(activation);
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: seller.id } })).portfolioActive, false);
  await event({ ...activation, payment_status: 'paid' }, 'checkout.session.async_payment_succeeded');
  assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: seller.id } })).portfolioActive, true);
  assert.equal(
    (await post('/api/payments/connect', { plan: 'basic', version: '2027-01-01' })).json().ready,
    true,
  );
  const orderData = {
    buyer_name: 'Kupujący testowy',
    buyer_email: 'guest@example.invalid',
    buyer_phone: '123456789',
    quantity: 1,
    payment_method: 'stripe',
    shipping_method: 'courier',
    shipping_address: 'Testowa 1',
    shipping_city: 'Warszawa',
    shipping_postal: '00-001',
    terms_accepted: true,
    total_grosz: 12049,
  };
  const order = async (choice, expectedFee) => {
    const item = await publish(choice);
    assert.equal(item.statusCode, 201, item.body);
    const res = await post('/api/orders/guest', {
      ...orderData,
      checkout_key: randomUUID(),
      item_id: item.json().id,
    });
    assert.equal(res.statusCode, 201, res.body);
    const { id, data } = sessions.at(-1);
    assert.deepEqual(data.allowed_payment_method_types, ['card', 'blik']);
    assert.equal(data.payment_intent_data.application_fee_amount, expectedFee);
    assert.equal(data.payment_intent_data.transfer_data.destination, connected.id);
    return {
      item: item.json(),
      order: res.json(),
      session: { id, metadata: data.metadata, amount_total: 12049, currency: 'pln', payment_status: 'paid' },
    };
  };
  const basic = await order(900, 900);
  await event(basic.session);
  assert.equal(
    (await post('/api/payments/connect', { plan: 'pro', version: '2027-01-01' })).json().ready,
    true,
  );
  const sale = await order(undefined, 600);
  await event(sale.session);
  assert.equal(
    (await prisma.order.findUniqueOrThrow({ where: { id: sale.order.id } })).paymentStatus,
    'PAID',
  );
  const expired = await order(undefined, 600);
  await Promise.all([
    event({ ...expired.session, payment_status: 'unpaid' }, 'checkout.session.expired'),
    event({ ...expired.session, payment_status: 'unpaid' }, 'checkout.session.expired'),
  ]);
  assert.equal((await prisma.item.findUniqueOrThrow({ where: { id: expired.item.id } })).quantity, 1);
  const pair=await Promise.all([publish(),publish()]);
  const both=await post('/api/entities/Order',{...orderData,item_id:pair[0].json().id,extras:[{id:pair[1].json().id}],checkout_key:randomUUID(),total_grosz:24098});
  // Sellers cannot buy their own group.
  assert.equal(both.statusCode,409);
  const guest=await app.inject({method:'POST',url:'/api/orders/guest',remoteAddress:'127.0.0.88',headers,
    payload:{...orderData,item_id:pair[0].json().id,extras:[{id:pair[1].json().id}],checkout_key:randomUUID(),total_grosz:24098}});
  assert.equal(guest.statusCode,201,guest.body);
  const {id,data}=sessions.at(-1);
  assert.equal(data.payment_intent_data.application_fee_amount,1200);
  await event({id,metadata:data.metadata,payment_status:'unpaid'},'checkout.session.expired');
  assert.equal(await prisma.item.count({where:{id:{in:pair.map(i=>i.json().id)},quantity:1,status:'AVAILABLE'}}),2);
  console.log(
    'Passed: Warsaw cutoff, free promotion, concurrent 20th listing, paid credits, repeated webhook, commission listing, Connect sale and expiry.',
  );
} finally {
  mock.timers.reset();
  mock.restoreAll();
  await app.close();
  await prisma.$disconnect();
}
