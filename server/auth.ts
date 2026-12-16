import { parcelSizes } from './shipping.js';
import { serviceName, serviceOrigin } from './siteBrand.js';
import crypto from 'node:crypto';
import argon2 from 'argon2';
import nodemailer from 'nodemailer';
import { z } from 'zod';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { prisma } from './db.js';
import { canCreatePortfolio, getConfig } from './config.js';
import { decryptProfileValue, encryptProfileValue } from './privateProfile.js';

const SESSION_COOKIE = 'zreki_session';
const GOOGLE_STATE_COOKIE = 'zreki_google_state';
const GOOGLE_RETURN_COOKIE = 'zreki_google_return';
const SESSION_DAYS = 30;
const hash = (value: string) => crypto.createHash('sha256').update(value).digest('hex');
const token = () => crypto.randomBytes(32).toString('base64url');
const otp = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
const credentials = z.object({ email: z.string().trim().email().max(320), password: z.string().min(12).max(128) });
const publicUser = (user: any) => ({ id: user.id, email: user.email, full_name: user.fullName, role: user.role.toLowerCase(), phone: user.phone, bio: user.bio, avatar_url: user.avatarUrl, shipping_size: user.shippingSize, shipping_name: user.shippingName, address: user.address, city: user.city, province: user.province, postal_code: user.postalCode, blik_number: decryptProfileValue(user.blikNumberCiphertext), bank_account: decryptProfileValue(user.bankAccountCiphertext), notifications_enabled: user.notificationsEnabled, newsletter_enabled: user.newsletterEnabled, show_phone: user.showPhone, show_email: user.showEmail, can_create_portfolio: canCreatePortfolio(user), portfolio_active: user.portfolioActive, onboarding_done: user.onboardingDone });

function safeReturnPath(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/';
  try {
    const path = new URL(value, 'https://return.invalid');
    if (path.origin !== 'https://return.invalid' || /^\/api(?:\/|$)/i.test(path.pathname)) return '/';
    return path.pathname + path.search + path.hash;
  } catch { return '/'; }
}

function googleCallbackUrl(request: FastifyRequest) {
  const origin = getConfig().NODE_ENV === 'production' ? serviceOrigin(request) : process.env.GOOGLE_CALLBACK_URL;
  return origin ? new URL('/api/auth/google/callback', origin).toString() : null;
}

function cookieOptions() {
  const config = getConfig();
  return { httpOnly: true, secure: config.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge: SESSION_DAYS * 86_400 };
}
export async function sendMail(to: string, subject: string, text: string) {
  const env = process.env;
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.SMTP_FROM) throw new Error('SMTP is not configured');
  const transporter = nodemailer.createTransport({ host: env.SMTP_HOST, port: Number(env.SMTP_PORT ?? 587), secure: env.SMTP_SECURE === 'true', auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } });
  await transporter.sendMail({ from: env.SMTP_FROM, to, subject, text });
}
async function createSession(reply: FastifyReply, userId: string, request: FastifyRequest) {
  const rawToken = token();
  await prisma.session.create({ data: { userId, tokenHash: hash(rawToken), expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000), userAgent: request.headers['user-agent'], ip: request.ip } });
  reply.setCookie(SESSION_COOKIE, rawToken, cookieOptions());
}
export async function currentUser(request: FastifyRequest) {
  const rawToken = request.cookies[SESSION_COOKIE];
  if (!rawToken) return null;
  const session = await prisma.session.findUnique({ where: { tokenHash: hash(rawToken) }, include: { user: true } });
  if (!session || session.expiresAt <= new Date() || session.user.status !== 'ACTIVE') return null;
  return session.user;
}

async function sendVerificationCode(user: {id:string; email:string}, request: FastifyRequest) {
  const code = otp();
  const tokenHash = hash(user.id + ':' + code);
  const expiresAt = new Date(Date.now() + 15 * 60_000);
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
    await tx.authToken.deleteMany({where:{userId:user.id, purpose:'EMAIL_VERIFY', usedAt:null}});
    await tx.authToken.upsert({
      where:{tokenHash}, create:{userId:user.id, purpose:'EMAIL_VERIFY', tokenHash, expiresAt}, update:{expiresAt, usedAt:null},
    });
  });
  try {
    await sendMail(user.email, `Kod potwierdzający — ${serviceName}`, `Twój kod potwierdzający: ${code}\n\nKod jest ważny przez 15 minut.`);
    return true;
  } catch (error) {
    request.log.warn({code:(error as NodeJS.ErrnoException).code}, 'Verification email delivery failed');
    return false;
  }
}

export async function registerAuthRoutes(app: FastifyInstance) {
  // Give session reads their own counter with the configured per-IP limit.
  app.get('/api/auth/me', { config: { rateLimit: {} } }, async (request, reply) => {
    reply.header('Cache-Control', 'no-store');
    const user = await currentUser(request);
    if (user) return { user: publicUser(user) };
    if ((request.query as { optional?: string }).optional === '1') return { user: null };
    return reply.code(401).send({ error: 'unauthorized' });
  });
  app.post('/api/auth/register', { onRequest: app.csrfProtection, config: { rateLimit: { max: 5, timeWindow: '1 hour' } } }, async (request, reply) => {
    const parsed = credentials.extend({invite:z.string().regex(/^[a-zA-Z0-9_-]{1,120}$/).nullish()}).safeParse(request.body);
    if (!parsed.success) {
      const field = parsed.error.issues[0]?.path[0];
      return reply.code(400).send({error:field === 'password' ? 'invalid_password_length' : 'invalid_email'});
    }
    const {password} = parsed.data;
    const email = parsed.data.email.toLowerCase();
    let user = await prisma.user.findUnique({where:{email}});
    let created = false;
    if (!user) {
      try {
        const code=parsed.data.invite;
        const inviter=code ? await prisma.user.findFirst({where:{OR:[{id:code},{legacyId:code}],status:'ACTIVE'},select:{id:true}}) : null;
        user = await prisma.user.create({data:{email,invitedBy:inviter?.id, passwordHash:await argon2.hash(password), passwordResetRequired:false, status:'ACTIVE'}});
        created = true;
      } catch (error) {
        if ((error as {code?:string}).code !== 'P2002') throw error;
        user = await prisma.user.findUniqueOrThrow({where:{email}});
      }
    }
    if (!created && (user.emailVerifiedAt || user.status !== 'ACTIVE' || user.passwordResetRequired ||
        !user.passwordHash || !await argon2.verify(user.passwordHash,password))) {
      return reply.code(409).send({error:'email_in_use'});
    }
    if (!await sendVerificationCode(user,request)) return reply.code(503).send({error:'verification_email_unavailable'});
    return reply.code(201).send({ ok: true });
  });
  app.post('/api/auth/email/verify', { onRequest: app.csrfProtection, config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } }, async (request, reply) => {
    const input = z.object({ email: z.string().trim().email(), code: z.string().regex(/^\d{6}$/) }).parse(request.body);
    const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!user || user.status !== 'ACTIVE' || user.emailVerifiedAt || user.passwordResetRequired) return reply.code(400).send({ error: 'invalid_or_expired_code' });
    const verified = await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
      const record = await tx.authToken.findFirst({where:{userId:user.id, purpose:'EMAIL_VERIFY',
        tokenHash:{in:[hash(user.id + ':' + input.code), hash(input.code)]}, usedAt:null, expiresAt:{gt:new Date()}}});
      if (!record) return null;
      const changed = await tx.user.updateMany({where:{id:user.id,emailVerifiedAt:null,status:'ACTIVE',passwordResetRequired:false},data:{emailVerifiedAt:new Date()}});
      if (!changed.count) return null;
      await tx.authToken.deleteMany({where:{userId:user.id,purpose:'EMAIL_VERIFY'}});
      return tx.user.findUniqueOrThrow({where:{id:user.id}});
    });
    if (!verified) return reply.code(400).send({error:'invalid_or_expired_code'});
    await createSession(reply, user.id, request); return { user: publicUser(verified) };
  });
  app.post('/api/auth/email/resend', { onRequest: app.csrfProtection, config: { rateLimit: { max: 3, timeWindow: '1 hour' } } }, async (request, reply) => {
    const email = z.object({ email: z.string().trim().email() }).parse(request.body).email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (user?.status === 'ACTIVE' && !user.emailVerifiedAt && !user.passwordResetRequired && user.passwordHash && !await sendVerificationCode(user,request)) {
      return reply.code(503).send({error:'verification_email_unavailable'});
    }
    return { ok: true };
  });
  app.post('/api/auth/login', { onRequest: app.csrfProtection, config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } }, async (request, reply) => {
    const parsed = credentials.safeParse(request.body);
    if (!parsed.success) return reply.code(401).send({ error:'invalid_credentials' });
    const input = parsed.data; const user = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!user) return reply.code(401).send({ error: 'invalid_credentials' });
    if (user.status !== 'ACTIVE') return reply.code(403).send({ error: 'account_unavailable' });
    if (user.passwordResetRequired && !user.passwordHash) return reply.code(403).send({ error: 'password_reset_required' });
    if (!user.passwordHash || !await argon2.verify(user.passwordHash, input.password)) return reply.code(401).send({ error: 'invalid_credentials' });
    if (!user.emailVerifiedAt) return reply.code(403).send({ error: 'email_unverified' });
    if (user.passwordResetRequired) return reply.code(403).send({ error: 'password_reset_required' });
    await createSession(reply, user.id, request); return { user: publicUser(user) };
  });
  app.post('/api/auth/logout', { onRequest: app.csrfProtection }, async (request, reply) => { const rawToken = request.cookies[SESSION_COOKIE]; if (rawToken) await prisma.session.deleteMany({ where: { tokenHash: hash(rawToken) } }); reply.clearCookie(SESSION_COOKIE, cookieOptions()); return reply.code(204).send(); });
  app.patch('/api/auth/me', { onRequest: app.csrfProtection }, async (request, reply) => {
    const user = await currentUser(request); if (!user) return reply.code(401).send({ error: 'unauthorized' });
    const input = z.object({ full_name: z.string().max(160).nullish(), shipping_size: z.enum(parcelSizes).nullish(), shipping_name: z.string().max(160).nullish(), phone: z.string().max(50).nullish(), bio: z.string().max(3000).nullish(), avatar_url: z.string().max(2000).nullish(), address: z.string().max(300).nullish(), city: z.string().max(120).nullish(), province: z.string().max(120).nullish(), postal_code: z.string().max(30).nullish(), blik_number: z.string().max(50).nullish(), bank_account: z.string().max(64).nullish(), notifications_enabled: z.boolean().optional(), newsletter_enabled: z.boolean().optional(), show_phone: z.boolean().optional(), show_email: z.boolean().optional(), user_type: z.string().max(80).nullish(), terms_accepted: z.boolean().optional(), onboarding_done: z.boolean().optional() }).strict().parse(request.body);
    const updated = await prisma.user.update({ where: { id: user.id }, data: { fullName: input.full_name, shippingSize: input.shipping_size, shippingName: input.shipping_name, phone: input.phone, bio: input.bio, avatarUrl: input.avatar_url, address: input.address, city: input.city, province: input.province, postalCode: input.postal_code, ...(input.blik_number !== undefined ? { blikNumberCiphertext: encryptProfileValue(input.blik_number) } : {}), ...(input.bank_account !== undefined ? { bankAccountCiphertext: encryptProfileValue(input.bank_account) } : {}), notificationsEnabled: input.notifications_enabled, newsletterEnabled: input.newsletter_enabled, showPhone: input.show_phone, showEmail: input.show_email, userType: input.user_type, termsAccepted: input.terms_accepted, onboardingDone: input.onboarding_done } });
    return { user: publicUser(updated) };
  });
  app.post('/api/auth/password/forgot', { onRequest: app.csrfProtection, config: { rateLimit: { max: 3, timeWindow: '1 hour' } } }, async (request) => {
    const email = z.object({ email: z.string().trim().email() }).parse(request.body).email.toLowerCase(); const user = await prisma.user.findUnique({ where: { email } });
    if (user?.status === 'ACTIVE') { const rawToken = token(); await prisma.authToken.deleteMany({ where: { userId: user.id, purpose: 'PASSWORD_RESET' } }); await prisma.authToken.create({ data: { userId: user.id, purpose: 'PASSWORD_RESET', tokenHash: hash(rawToken), expiresAt: new Date(Date.now() + 60 * 60_000) } }); await sendMail(email, `Ustaw nowe hasło — ${serviceName}`, `Ustaw nowe hasło: ${serviceOrigin(request)}/ResetPassword?token=${rawToken}`); }
    return { ok: true };
  });
  app.post('/api/auth/password/reset', { onRequest: app.csrfProtection, config: { rateLimit: { max: 5, timeWindow: '1 hour' } } }, async (request, reply) => {
    const input = z.object({ token: z.string().min(20), password: z.string().min(12).max(128) }).parse(request.body); const record = await prisma.authToken.findUnique({ where: { tokenHash: hash(input.token) } });
    if (!record || record.purpose !== 'PASSWORD_RESET' || record.usedAt || record.expiresAt <= new Date()) return reply.code(400).send({ error: 'invalid_or_expired_token' });
    await prisma.$transaction([prisma.user.update({ where: { id: record.userId }, data: { passwordHash: await argon2.hash(input.password), passwordResetRequired: false } }), prisma.authToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }), prisma.session.deleteMany({ where: { userId: record.userId } })]);
    return reply.code(204).send();
  });
  app.get('/api/auth/google', async (request, reply) => {
    const { GOOGLE_CLIENT_ID } = process.env;
    const GOOGLE_CALLBACK_URL = googleCallbackUrl(request);
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CALLBACK_URL) return reply.code(503).send({ error: 'google_oauth_unavailable' });
    const state = token();
    reply.setCookie(GOOGLE_STATE_COOKIE, state, { ...cookieOptions(), maxAge: 600 });
    const returnTo = safeReturnPath((request.query as { returnTo?: unknown }).returnTo);
    reply.setCookie(GOOGLE_RETURN_COOKIE, returnTo, { ...cookieOptions(), maxAge: 600 });
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({ client_id: GOOGLE_CLIENT_ID, redirect_uri: GOOGLE_CALLBACK_URL, response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' }).toString();
    return reply.redirect(url.toString());
  });
  app.get('/api/auth/google/callback', async (request, reply) => {
    const query = z.object({ code: z.string().min(1), state: z.string().min(20) }).safeParse(request.query);
    const expectedState = request.cookies[GOOGLE_STATE_COOKIE];
    const returnTo = safeReturnPath(request.cookies[GOOGLE_RETURN_COOKIE]);
    reply.clearCookie(GOOGLE_STATE_COOKIE, cookieOptions());
    reply.clearCookie(GOOGLE_RETURN_COOKIE, cookieOptions());
    if (!query.success || !expectedState || expectedState.length !== query.data.state.length || !crypto.timingSafeEqual(Buffer.from(expectedState), Buffer.from(query.data.state))) return reply.code(400).send({ error: 'invalid_oauth_state' });
    const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = process.env;
    const GOOGLE_CALLBACK_URL = googleCallbackUrl(request);
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_CALLBACK_URL) return reply.code(503).send({ error: 'google_oauth_unavailable' });
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code: query.data.code, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET, redirect_uri: GOOGLE_CALLBACK_URL, grant_type: 'authorization_code' }).toString() });
    if (!tokenResponse.ok) return reply.code(401).send({ error: 'google_token_exchange_failed' });
    const tokenPayload = await tokenResponse.json() as { access_token?: string };
    if (!tokenPayload.access_token) return reply.code(401).send({ error: 'google_token_missing' });
    const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: `Bearer ${tokenPayload.access_token}` } });
    const profile = await profileResponse.json() as { sub?: string, email?: string, email_verified?: boolean, name?: string };
    if (!profileResponse.ok || !profile.sub || !profile.email || !profile.email_verified) return reply.code(401).send({ error: 'google_profile_invalid' });
    const email = profile.email.toLowerCase();
    let user = await prisma.user.findFirst({ where: { OR: [{ googleSubject: profile.sub }, { email }] } });
    if (!user) user = await prisma.user.create({ data: { email, fullName: profile.name ?? null, googleSubject: profile.sub, passwordResetRequired: false, emailVerifiedAt: new Date() } });
    else if (user.googleSubject !== profile.sub || !user.emailVerifiedAt) user = await prisma.user.update({ where: { id: user.id }, data: { googleSubject: profile.sub, fullName: user.fullName ?? profile.name ?? null, emailVerifiedAt: user.emailVerifiedAt ?? new Date() } });
    if (user.status !== 'ACTIVE') return reply.code(403).send({ error: 'account_unavailable' });
    await createSession(reply, user.id, request);
    return reply.redirect(new URL(returnTo, serviceOrigin(request)).toString());
  });
}
