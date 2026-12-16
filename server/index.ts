import { recordVisit } from './visibility.js';
import { catalogRenderer } from './renderCatalog.js';
import {registerAdminOrders} from './adminOrders.js';
import {registerAiUsage} from './aiUsage.js';
import { OrderFlowError } from './orderPayments.js';
import { isPrototype } from './siteBrand.js';
import Fastify from 'fastify';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import csrf from '@fastify/csrf-protection';
import helmet from '@fastify/helmet';
import multipart from '@fastify/multipart';
import rateLimit from '@fastify/rate-limit';
import staticFiles from '@fastify/static';
import rawBody from 'fastify-raw-body';
import { getConfig } from './config.js';
import { currentUser, registerAuthRoutes } from './auth.js';
import { prisma } from './db.js';
import { registerWorkshopRoutes } from './workshop.js';
import { registerActivityRoutes } from './activity.js';
import { registerStudioDirectory } from './studios.js';
import { registerEntityRoutes } from './entities.js';
import { registerFunctionRoutes } from './functions.js';
import { registerSeoRoutes } from './seo.js';
import { registerPaymentRoutes } from './payments.js';

export async function buildServer() {
  const config = getConfig();
  const app = Fastify({ logger: { level: config.LOG_LEVEL }, trustProxy: true });

  app.addHook('onRequest', async (request, reply) => {
    const alias = request.hostname === 'www.dzikitarg.pl';
    const oldPage = request.hostname === 'prototype.kraczo.2ap.pl' &&
      ['GET', 'HEAD'].includes(request.method) && !request.url.startsWith('/api/');
    if (alias || oldPage) return reply.code(308).redirect('https://dzikitarg.pl' + request.url);
  });

  // User agents are self-reported. Record only the matched token and the response status.
  app.addHook('onResponse', async (request, reply) => {
    if (request.hostname !== 'dzikitarg.pl') return;
    // Keep counters only. Paths, IP addresses, query strings and order IDs are never stored.
    const api = request.url.startsWith('/api/');
    if (reply.statusCode === 404 || reply.statusCode >= 500) {
      await recordVisit(api ? 'http:api' : 'http:page', reply.statusCode)
        .catch(() => request.log.warn('HTTP count unavailable'));
    }
    if (api) return;
    const token = request.headers['user-agent']?.match(/\b(Pinterestbot|Googlebot|bingbot|OAI-SearchBot|GPTBot|ChatGPT-User|Claude-SearchBot|ClaudeBot|PerplexityBot|Perplexity-User)\b/i);
    if (token && request.method==='GET') await recordVisit('bot:'+token[1].toLowerCase(),reply.statusCode).catch(()=>request.log.warn('Crawler count unavailable'));
    if (token) request.log.info({ crawler:token[1], status:reply.statusCode }, 'catalog crawl');
  });

  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, { origin: [config.APP_ORIGIN, 'https://dzikitarg.pl', 'https://prototype.kraczo.2ap.pl'], credentials: true });
  await app.register(cookie, { secret: config.SESSION_SECRET, hook: 'onRequest' });
  await app.register(rateLimit, { global: true, max: config.RATE_LIMIT_MAX, timeWindow: config.RATE_LIMIT_WINDOW_MS });
  await app.register(multipart, { limits: { fileSize: config.MAX_UPLOAD_BYTES, files: 8 } });
  await app.register(csrf, { cookieOpts: { signed: true, httpOnly: true, sameSite: 'lax', secure: config.NODE_ENV === 'production' } });
  await app.register(rawBody, { field: 'rawBody', global: false, encoding: false, runFirst: true });

  app.get('/api/health', async () => ({ status: 'ok', service: 'dzikitarg-api', timestamp: new Date().toISOString() }));
  app.get('/api/locale', async request => {
    const headers = request.headers;
    const candidates = [headers['cf-ipcountry'], headers['cloudfront-viewer-country'], headers['x-vercel-ip-country']];
    const country = candidates.find(value => typeof value === 'string' && /^[A-Z]{2}$/.test(value));
    return { country: country || null };
  });
  app.get('/api/csrf', async (_request, reply) => ({ csrfToken: reply.generateCsrf() }));
  // A gallery can fetch many photos during a single catalog visit.
  const mediaLimits = { rateLimit: { max: 600, timeWindow: '1 minute' } };
  app.get('/api/media/:id', { config: mediaLimits }, async (request, reply) => {
    const id = z.object({ id: z.string().cuid() }).parse(request.params).id;
    const file = await prisma.storedFile.findUnique({ where: { id } });
    if (!file) return reply.code(404).send({ error: 'not_found' });
    if (file.isPrivate) {
      const user = await currentUser(request); if (!user) return reply.code(401).send({ error: 'unauthorized' });
      const url = `/api/media/${file.id}`;
      const allowed = await prisma.message.findFirst({ where: { AND: [{ OR: [{ imageUrl: url }, { fileUrl: url }] }, { OR: [{ senderId: user.id }, { receiverId: user.id }] }] } });
      if (!allowed) return reply.code(403).send({ error: 'forbidden' });
    }
    const filePath = path.resolve(config.STORAGE_ROOT, file.storageKey);
    if (!filePath.startsWith(`${path.resolve(config.STORAGE_ROOT)}${path.sep}`) || !fs.existsSync(filePath)) return reply.code(404).send({ error: 'file_missing' });
    // Check access and the original first. A missing preview must never hide an offer.
    if (!file.isPrivate && (request.query as { preview?: string }).preview === 'card') {
      const thumb = path.resolve(config.STORAGE_ROOT, '.cards', file.id + '.webp');
      if (fs.existsSync(thumb)) {
        return reply.header('Cache-Control', 'private, max-age=86400').type('image/webp').send(fs.createReadStream(thumb));
      }
    }
    reply.header('Cache-Control', file.isPrivate ? 'private, no-store' : 'private, max-age=86400');
    return reply.type(file.mimeType).send(fs.createReadStream(filePath));
  });
  await registerAuthRoutes(app);
  await registerEntityRoutes(app);
  registerStudioDirectory(app);
  registerActivityRoutes(app);
  registerAiUsage(app);
  registerAdminOrders(app);
  await app.register(async feature => registerWorkshopRoutes(feature));
  await registerFunctionRoutes(app);
  await registerSeoRoutes(app);
  await registerPaymentRoutes(app);
  // A shared Passenger installation serves both the preview and the earlier storefront.
  const splitBrand = fs.existsSync(path.resolve('dist/dzikitarg.html'));
  await app.register(staticFiles, { root: path.resolve('dist'), wildcard: false, index: false,
    globIgnore: ['index.html','dzikitarg.html','legacy-home.html'] });
  const render = catalogRenderer(splitBrand ? 'dist/dzikitarg.html' : 'dist/index.html');
  app.setNotFoundHandler((request, reply) => {
    if (request.url.startsWith('/api/')) return reply.code(404).send({error:'not_found'});
    if (request.hostname === 'dzikitarg.pl' && ['GET','HEAD'].includes(request.method)) return render(request,reply);
    return reply.type('text/html').sendFile(splitBrand && isPrototype(request) ? 'dzikitarg.html'
      : splitBrand && ['/', '/index.html'].includes(request.url.split('?')[0]) ? 'legacy-home.html' : 'index.html');
  });
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof OrderFlowError) return reply.code(error.statusCode).send({ error: error.message });
    if (error instanceof z.ZodError) return reply.code(400).send({error:'invalid_request'});
    if ((error as {statusCode?:number}).statusCode === 429) return reply.code(429).send({error:'too_many_requests'});
    request.log.error(error);
    const statusCode = (error as { statusCode?: number }).statusCode;
    reply.status(statusCode && statusCode < 500 ? statusCode : 500).send({ error: 'internal_error', requestId: request.id });
  });
  return app;
}

const isDirectRun = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url;
if (isDirectRun) {
  const config = getConfig();
  const app = await buildServer();
  await app.listen({ port: config.PORT, host: '127.0.0.1' });
}
