import { visibilityReport, recordVisit } from './visibility.js';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { currentUser } from './auth.js';
import { prisma } from './db.js';

const heartbeatBody = z.object({ guestId: z.string().uuid().optional() });

const dateString = z.string().date().refine(value => !value.startsWith('0000'));
const historyRange = z.object({ from: dateString, to: dateString });
const clickReport = z.object({
  account:z.string().min(1).max(160), stream:z.string().uuid(), day:dateString,
  clicks:z.number().int().min(1).max(2147483647),
});
const warsawDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' });

async function requireActivityAdmin(request: FastifyRequest, reply: FastifyReply) {
  reply.header('Cache-Control', 'private, no-store');
  const user = await currentUser(request);
  if (!user) return reply.code(401).send({ error: 'unauthorized' });
  if (user.role !== 'ADMIN') return reply.code(403).send({ error: 'forbidden' });
}

async function activityDays(db: Prisma.TransactionClient, range?: z.infer<typeof historyRange>) {
  return db.$queryRaw<{ day: string; views: number | null; users: number | null; guests: number | null }[]>`
    WITH bounds AS (
      SELECT (now() AT TIME ZONE 'Europe/Warsaw')::date AS today,
             (SELECT min(day) FROM daily_user_activity) AS first_user_day,
             (SELECT min(day) FROM daily_guest_counts) AS first_guest_day,
             (SELECT min(day) FROM daily_page_views) AS first_view_day
    ), period AS (
      SELECT bounds.*,
             CASE WHEN ${range?.from ?? null}::date IS NULL THEN today - 29
                  ELSE greatest(${range?.from ?? null}::date, least(first_user_day, first_guest_day, first_view_day, today)) END AS start_day,
             coalesce(${range?.to ?? null}::date, today) AS end_day
      FROM bounds
    ), calendar AS (
      SELECT start_day + offset_days AS day, period.*
      FROM period CROSS JOIN generate_series(0, end_day - start_day) AS offset_days
    )
    SELECT to_char(c.day, 'YYYY-MM-DD') AS day,
           CASE WHEN c.day >= coalesce(c.first_user_day, c.today) THEN
             (SELECT count(*)::int FROM daily_user_activity a WHERE a.day = c.day) END AS users,
           CASE WHEN c.day >= c.first_guest_day THEN coalesce(g.visitors, 0) END AS guests,
           CASE WHEN c.day >= c.first_view_day THEN coalesce(v.views, 0)::float8 END AS views
    FROM calendar c LEFT JOIN daily_guest_counts g ON g.day = c.day
    LEFT JOIN daily_page_views v ON v.day = c.day
    ORDER BY c.day
  `;
}

async function activityTotals(db: Prisma.TransactionClient, from: string, to: string) {
  const [current, previous] = await db.$queryRaw<{
    from: string; to: string; users: number | null; guests: number | null;
    views: number | null; viewsSince: string | null; usersSince: string; guestsSince: string | null;
  }[]>`
    WITH selected AS (
      SELECT ${from}::date AS start_day, ${to}::date AS end_day
    ), periods AS (
      SELECT start_day, end_day, false AS previous FROM selected
      UNION ALL
      SELECT start_day - (end_day - start_day + 1), start_day - 1, true FROM selected
    ), coverage AS (
      SELECT coalesce((SELECT min(day) FROM daily_user_activity),
                      (now() AT TIME ZONE 'Europe/Warsaw')::date) AS first_user_day,
             (SELECT min(day) FROM daily_guest_counts) AS first_guest_day,
             (SELECT min(day) FROM daily_page_views) AS first_view_day
    )
    SELECT to_char(start_day, 'YYYY-MM-DD') AS "from", to_char(end_day, 'YYYY-MM-DD') AS "to",
           CASE WHEN end_day >= first_user_day THEN (
             SELECT count(DISTINCT user_id)::int FROM daily_user_activity WHERE day BETWEEN start_day AND end_day
           ) END AS users,
           CASE WHEN end_day >= first_guest_day THEN
             CASE WHEN daily.browser_days = measured.browser_days THEN measured.browsers
                  WHEN daily.active_days <= 1 THEN daily.browser_days::int END
           END AS guests,
           CASE WHEN end_day >= first_view_day THEN (
             SELECT coalesce(sum(views), 0)::float8 FROM daily_page_views WHERE day BETWEEN start_day AND end_day
           ) END AS views,
           to_char(first_view_day, 'YYYY-MM-DD') AS "viewsSince",
           to_char(first_user_day, 'YYYY-MM-DD') AS "usersSince",
           to_char(first_guest_day, 'YYYY-MM-DD') AS "guestsSince"
    FROM periods CROSS JOIN coverage
    CROSS JOIN LATERAL (
      SELECT count(*) AS browser_days, count(DISTINCT visitor_hash)::int AS browsers
      FROM daily_guest_visits WHERE day BETWEEN start_day AND end_day
    ) measured
    CROSS JOIN LATERAL (
      SELECT coalesce(sum(visitors), 0) AS browser_days,
             count(*) FILTER (WHERE visitors > 0) AS active_days
      FROM daily_guest_counts WHERE day BETWEEN start_day AND end_day
    ) daily
    WHERE start_day >= DATE '0001-01-01'
    ORDER BY previous
  `;
  return {
    ...current,
    previous: previous ? {
      from: previous.from, to: previous.to,
      views: current.viewsSince && previous.from >= current.viewsSince ? previous.views : null,
      users: previous.from >= current.usersSince ? previous.users : null,
      guests: current.guestsSince && previous.from >= current.guestsSince ? previous.guests : null,
    } : null,
  };
}

export function registerActivityRoutes(app: FastifyInstance) {
  app.addHook('onResponse', async (request, reply) => {
    if (request.hostname !== 'dzikitarg.pl' || request.method !== 'GET' ||
        (reply.statusCode !== 200 && reply.statusCode !== 304)) return;

    const dest = request.headers['sec-fetch-dest'];
    if (dest ? dest !== 'document' : !request.headers.accept?.includes('text/html')) return;
    if ([request.headers.purpose, request.headers['sec-purpose']].some(value => String(value).includes('prefetch'))) return;
    const pathname = request.url.split('?')[0];
    if (/^\/(?:api|assets|brand|\.well-known)(?:\/|$)/.test(pathname) ||
        (/\.\w+\/?$/.test(pathname) && !pathname.endsWith('.html'))) return;
    const type = reply.getHeader('content-type');
    if ((type || reply.statusCode !== 304) && !String(type).startsWith('text/html')) return;

    await prisma.$executeRaw`INSERT INTO daily_page_views (day, views)
      VALUES ((now() AT TIME ZONE 'Europe/Warsaw')::date, 1)
      ON CONFLICT (day) DO UPDATE SET views = daily_page_views.views + 1`;
  });

  app.post('/api/activity/heartbeat', { onRequest: app.csrfProtection }, async (request, reply) => {
    const parsed = heartbeatBody.safeParse(request.body ?? {});
    if (!parsed.success) return reply.code(400).send({ error: 'invalid_guest_id' });
    const { guestId } = parsed.data;
    const user = await currentUser(request);

    if (!user) {
      if (!guestId) return reply.code(401).send({ error: 'unauthorized' });
      await prisma.$executeRaw`INSERT INTO guest_presence (visitor_id, last_guest_at)
        VALUES (${guestId}::uuid, now())
        ON CONFLICT (visitor_id) DO UPDATE SET last_guest_at = EXCLUDED.last_guest_at, is_guest = true
        WHERE guest_presence.last_guest_at <= EXCLUDED.last_guest_at AND (
          NOT guest_presence.is_guest OR guest_presence.last_guest_at < EXCLUDED.last_guest_at - interval '20 seconds'
          OR guest_presence.last_guest_at < date_trunc('day', EXCLUDED.last_guest_at, 'Europe/Warsaw')
        )`;
      await prisma.$executeRaw`DELETE FROM guest_presence WHERE last_guest_at < now() - interval '2 days'`;
      return reply.code(204).send();
    }

    if (guestId) {
      await prisma.$executeRaw`UPDATE guest_presence SET is_guest = false WHERE visitor_id = ${guestId}::uuid AND is_guest`;
    }
    await prisma.$executeRaw`
      INSERT INTO daily_user_activity (day, user_id, last_seen_at)
      VALUES ((now() AT TIME ZONE 'Europe/Warsaw')::date, ${user.id}, now())
      ON CONFLICT (day, user_id) DO UPDATE SET last_seen_at = EXCLUDED.last_seen_at,
        login_count = coalesce(daily_user_activity.login_count, 0)
      WHERE daily_user_activity.last_seen_at < EXCLUDED.last_seen_at - interval '20 seconds'
    `;
    return reply.code(204).send();
  });

  app.post('/api/activity/clicks', { onRequest: app.csrfProtection }, async (request, reply) => {
    const user = await currentUser(request);
    if (!user) return reply.code(401).send({ error: 'unauthorized' });
    const parsed = clickReport.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'invalid_click_report' });
    const { account, day, stream, clicks } = parsed.data;
    if (account !== user.id) return reply.code(409).send({ error: 'account_changed' });
    const today = warsawDate.format(new Date());
    const yesterday = new Date(Date.parse(today + 'T00:00:00Z') - 86400000).toISOString().slice(0,10);
    if (day > today || day < yesterday) {
      return reply.code(400).send({ error: 'invalid_click_day' });
    }
    await prisma.$transaction(async tx => {
      // A report flushed just after midnight belongs to the preceding day.
      await tx.$executeRaw`INSERT INTO daily_user_activity (day, user_id, last_seen_at, login_count)
        VALUES (${day}::date, ${user.id}, least(now(), ((${day}::date + 1)::timestamp AT TIME ZONE 'Europe/Warsaw') - interval '1 millisecond'), 0)
        ON CONFLICT (day, user_id) DO UPDATE SET login_count = 0
        WHERE daily_user_activity.login_count IS NULL`;
      await tx.$executeRaw`INSERT INTO account_click_streams (day, user_id, stream_id, clicks)
        VALUES (${day}::date, ${user.id}, ${stream}::uuid, ${clicks})
        ON CONFLICT (day, user_id, stream_id) DO UPDATE SET clicks = EXCLUDED.clicks
        WHERE account_click_streams.clicks < EXCLUDED.clicks`;
    });
    return reply.code(204).send();
  });

  app.get('/api/admin/seo', {preHandler:requireActivityAdmin}, visibilityReport);
  app.post('/api/activity/source',{onRequest:app.csrfProtection,config:{rateLimit:{max:10,timeWindow:'1 minute'}}},async(request,reply)=>{
    const source=z.enum(['ChatGPT','Claude','Perplexity','Gemini','Copilot','Pinterest']).safeParse((request.body as any)?.source);
    if(!source.success) return reply.code(400).send({error:'invalid_source'});
    await recordVisit('visit:'+source.data,200);
    return reply.code(204).send();
  });
  app.get('/api/admin/activity/accounts', {preHandler:requireActivityAdmin}, async (request, reply) => {
    const range = historyRange.safeParse(request.query);
    if (!range.success || range.data.from > range.data.to || range.data.to > warsawDate.format(new Date())) {
      return reply.code(400).send({error:'invalid_date_range'});
    }
    const {from, to} = range.data;
    const accounts = await prisma.$queryRaw`
      WITH active AS (
        SELECT user_id, max(last_seen_at) AS seen, max(last_login_at) AS login, sum(login_count)::float8 AS logins
        FROM daily_user_activity WHERE day BETWEEN ${from}::date AND ${to}::date GROUP BY user_id
      ), clicks AS (
        SELECT user_id, sum(clicks)::float8 AS count FROM account_click_streams
        WHERE day BETWEEN ${from}::date AND ${to}::date GROUP BY user_id
      )
      SELECT u.id, u.full_name AS name, u.email, a.seen AS "lastSeen", a.login AS "lastLogin", a.logins,
             CASE WHEN a.logins IS NOT NULL THEN coalesce(c.count,0) END AS clicks
      FROM active a JOIN users u ON u.id = a.user_id LEFT JOIN clicks c ON c.user_id = a.user_id
      ORDER BY a.seen DESC, u.id`;
    const [coverage] = await prisma.$queryRaw<{since:string|null}[]>`
      SELECT to_char(min(day),'YYYY-MM-DD') AS since FROM daily_user_activity WHERE login_count IS NOT NULL`;
    return { accounts, since:coverage.since };
  });

  app.get('/api/admin/activity/history', { preHandler: requireActivityAdmin }, async (request, reply) => {
    const range = historyRange.safeParse(request.query);
    if (!range.success || range.data.from > range.data.to || range.data.to > warsawDate.format(new Date())) {
      return reply.code(400).send({ error: 'invalid_date_range' });
    }
    return prisma.$transaction(async db => ({
      days: await activityDays(db, range.data),
      totals: await activityTotals(db, range.data.from, range.data.to),
    }), { isolationLevel: 'RepeatableRead' });
  });

  app.get('/api/admin/activity', { preHandler: requireActivityAdmin }, async () => {
    return prisma.$transaction(async db => {
      const days = await activityDays(db);
      const today = days[days.length - 1];
      const [online] = await db.$queryRaw<{ users: number; guests: number }[]>`
        SELECT (SELECT count(DISTINCT user_id)::int FROM daily_user_activity
                WHERE last_seen_at >= now() - interval '5 minutes') AS users,
               (SELECT count(*)::int FROM guest_presence WHERE is_guest
                AND last_guest_at >= now() - interval '5 minutes') AS guests
      `;
      const [traffic] = await db.$queryRaw<{ week: number; month: number }[]>`
        WITH bounds AS (
          SELECT date_trunc('week', now() AT TIME ZONE 'Europe/Warsaw')::date AS week_start,
                 date_trunc('month', now() AT TIME ZONE 'Europe/Warsaw')::date AS month_start
        )
        SELECT coalesce(sum(views) FILTER (WHERE day >= week_start), 0)::float8 AS week,
               coalesce(sum(views) FILTER (WHERE day >= month_start), 0)::float8 AS month
        FROM daily_page_views, bounds WHERE day BETWEEN least(week_start, month_start) AND ${today.day}::date
      `;
      return {
        traffic: { ...traffic, today: today.views },
        online: online.users, today: today.users, guests: { online: online.guests, today: today.guests }, days,
        totals: {
          7: await activityTotals(db, days[days.length - 7].day, today.day),
          30: await activityTotals(db, days[0].day, today.day),
        },
      };
    }, { isolationLevel: 'RepeatableRead' });
  });
}
