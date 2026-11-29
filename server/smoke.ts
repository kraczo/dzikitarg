import { buildServer } from './index.js';

const app = await buildServer();
const response = await app.inject({ method: 'GET', url: '/api/health' });
if (response.statusCode !== 200 || response.json().status !== 'ok') throw new Error('Healthcheck failed');
const csrf = await app.inject({ method: 'GET', url: '/api/csrf' });
if (csrf.statusCode !== 200 || !csrf.json().csrfToken) throw new Error('CSRF token endpoint failed');
const paymentConfig = await app.inject({ method: 'GET', url: '/api/payments/config' });
if (paymentConfig.statusCode !== 200 || typeof paymentConfig.json().enabled !== 'boolean') throw new Error('Payment config endpoint failed');
const robots = await app.inject({ method: 'GET', url: '/robots.txt' });
if (robots.statusCode !== 200 || !robots.body.includes('Disallow: /')) throw new Error('Staging robots protection failed');
const csrfRejected = await app.inject({ method: 'POST', url: '/api/auth/login', payload: { email: 'nobody@example.invalid', password: 'invalid-password' } });
if (csrfRejected.statusCode < 400) throw new Error('CSRF protection failed');
await app.close();
console.log('API smoke test passed');
