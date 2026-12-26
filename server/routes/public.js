import { Router } from 'express';
import { db } from '../db.js';
import { getEnrichedData, getSettingsMap } from '../standings.js';
import { hashIp } from '../auth.js';

const router = Router();

function parseUserAgent(ua = '') {
  const s = ua.toLowerCase();
  let device = 'desktop';
  if (/ipad|tablet|playbook|silk/i.test(ua)) device = 'tablet';
  else if (/mobile|android|iphone|ipod|blackberry|iemobile|opera mini|telegram/i.test(ua))
    device = 'mobile';

  let os = 'Other';
  if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS';
  else if (/android/i.test(ua)) os = 'Android';
  else if (/windows/i.test(ua)) os = 'Windows';
  else if (/mac os x|macintosh/i.test(ua)) os = 'macOS';
  else if (/linux/i.test(ua)) os = 'Linux';

  let browser = 'Other';
  if (/telegram/i.test(ua)) browser = 'Telegram';
  else if (/edg\//i.test(ua)) browser = 'Edge';
  else if (/opr\/|opera/i.test(ua)) browser = 'Opera';
  else if (/chrome|crios/i.test(ua) && !/edg\//i.test(ua)) browser = 'Chrome';
  else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) browser = 'Safari';
  else if (/firefox|fxios/i.test(ua)) browser = 'Firefox';
  else if (s.includes('samsungbrowser')) browser = 'Samsung';

  return { device, os, browser };
}

router.get('/health', async (_req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({
      status: 'ok',
      dialect: db.dialect,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    res.status(500).json({ status: 'error', error: err.message });
  }
});

router.get('/overview', async (_req, res) => {
  try {
    const [data, settings] = await Promise.all([getEnrichedData(), getSettingsMap()]);

    const liveMatches = data.matches.filter((m) => m.status === 'live');
    const upcomingMatches = data.matches.filter((m) => m.status === 'scheduled');
    const recentFinished = data.matches
      .filter((m) => m.status === 'finished')
      .slice(-6)
      .reverse();

    // Sort upcoming by date/time ascending
    upcomingMatches.sort((a, b) =>
      `${a.match_date}T${a.match_time}`.localeCompare(`${b.match_date}T${b.match_time}`)
    );

    const nextMatch = upcomingMatches[0] || null;
    const todayMatches = upcomingMatches.slice(0, 4);

    res.json({
      settings,
      summary: data.summary,
      liveMatches,
      nextMatch,
      upcomingPreview: todayMatches,
      recentResults: recentFinished,
      standings: data.standings,
      topScorers: data.topScorers.slice(0, 5),
      topScoringTeams: data.topScoringTeams.slice(0, 5),
      playoffMatches: data.playoffMatches,
    });
  } catch (err) {
    console.error('[API /overview]', err);
    res.status(500).json({ error: 'Ma’lumotlarni yuklashda xatolik' });
  }
});

router.get('/matches', async (req, res) => {
  try {
    const data = await getEnrichedData();
    const { status, stage, group } = req.query;
    let matches = data.matches;

    if (status && status !== 'all') {
      matches = matches.filter((m) => m.status === status);
    }
    if (stage && stage !== 'all') {
      if (stage === 'playoff') {
        matches = matches.filter((m) => m.stage !== 'group');
      } else {
        matches = matches.filter((m) => m.stage === stage);
      }
    }
    if (group && group !== 'all') {
      matches = matches.filter((m) => m.group_code === String(group).toUpperCase());
    }

    res.json({
      matches,
      groups: data.groups,
      summary: data.summary,
    });
  } catch (err) {
    console.error('[API /matches]', err);
    res.status(500).json({ error: 'O‘yinlarni yuklashda xatolik' });
  }
});

router.get('/matches/:id', async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'Noto‘g‘ri ID' });
    const data = await getEnrichedData();
    const match = data.matches.find((m) => m.id === id);
    if (!match) return res.status(404).json({ error: 'O‘yin topilmadi' });
    res.json({ match });
  } catch (err) {
    console.error('[API /matches/:id]', err);
    res.status(500).json({ error: 'O‘yin ma’lumotini yuklashda xatolik' });
  }
});

router.get('/standings', async (_req, res) => {
  try {
    const [data, settings] = await Promise.all([getEnrichedData(), getSettingsMap()]);
    res.json({
      standings: data.standings,
      playoffMatches: data.playoffMatches,
      summary: data.summary,
      qualifyCount: Number.parseInt(settings.qualify_count || '2', 10),
    });
  } catch (err) {
    console.error('[API /standings]', err);
    res.status(500).json({ error: 'Guruh jadvalini yuklashda xatolik' });
  }
});

router.get('/stats', async (_req, res) => {
  try {
    const data = await getEnrichedData();
    res.json({
      topScorers: data.topScorers,
      topScoringTeams: data.topScoringTeams,
      bestDefenseTeams: data.bestDefenseTeams,
      summary: data.summary,
    });
  } catch (err) {
    console.error('[API /stats]', err);
    res.status(500).json({ error: 'Statistikani yuklashda xatolik' });
  }
});

router.get('/tournament', async (_req, res) => {
  try {
    const [data, settings] = await Promise.all([getEnrichedData(), getSettingsMap()]);
    res.json({
      settings,
      summary: data.summary,
      groups: data.standings.map((g) => ({
        group_id: g.group_id,
        code: g.code,
        name: g.name,
        teams_count: g.teams_count,
        teams: g.rows.map((r) => ({ id: r.team_id, name: r.name, short_name: r.short_name, accent_color: r.accent_color })),
      })),
    });
  } catch (err) {
    console.error('[API /tournament]', err);
    res.status(500).json({ error: 'Turnir ma’lumotini yuklashda xatolik' });
  }
});

router.post('/track', async (req, res) => {
  try {
    const ua = req.headers['user-agent'] || '';
    if (/bot|crawler|spider|headless|render-healthcheck|uptimerobot/i.test(ua)) {
      return res.json({ ok: true, ignored: true });
    }
    const rawPath = String(req.body?.path || '/').slice(0, 120);
    if (rawPath.startsWith('/admin')) {
      return res.json({ ok: true, ignored: true });
    }

    const visitorId = String(req.body?.visitorId || 'anon').slice(0, 64);
    const referrer = String(req.body?.referrer || '').slice(0, 200);
    const { device, os, browser } = parseUserAgent(ua);
    const ip =
      (req.headers['x-forwarded-for'] || '').toString().split(',')[0].trim() ||
      req.socket?.remoteAddress ||
      '';
    const ipHash = hashIp(ip);

    await db.query(
      `INSERT INTO visits (visitor_id, path, device, browser, os, referrer, user_agent, ip_hash, created_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [
        visitorId,
        rawPath,
        device,
        browser,
        os,
        referrer,
        ua.slice(0, 240),
        ipHash,
        new Date().toISOString(),
      ]
    );
    res.json({ ok: true });
  } catch {
    res.json({ ok: false });
  }
});

export default router;
