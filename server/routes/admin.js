import { Router } from 'express';
import { db } from '../db.js';
import { requireAdmin, signToken, verifyPassword } from '../auth.js';
import { getEnrichedData, getSettingsMap } from '../standings.js';

const router = Router();

// Admin login
router.post('/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      return res.status(400).json({ error: 'Email va parolni kiriting' });
    }

    const admin = await db.one(
      'SELECT id, email, password_hash, display_name FROM admins WHERE LOWER(email) = $1',
      [email]
    );
    if (!admin || !verifyPassword(password, admin.password_hash)) {
      return res.status(401).json({ error: 'Email yoki parol noto‘g‘ri' });
    }

    const token = signToken({
      id: Number(admin.id),
      email: admin.email,
      display_name: admin.display_name,
      role: 'admin',
    });

    res.setHeader(
      'Set-Cookie',
      `turnir_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`
    );

    res.json({
      token,
      admin: {
        id: Number(admin.id),
        email: admin.email,
        display_name: admin.display_name,
      },
    });
  } catch (err) {
    console.error('[ADMIN /login]', err);
    res.status(500).json({ error: 'Kirishda xatolik yuz berdi' });
  }
});

router.post('/logout', (_req, res) => {
  res.setHeader('Set-Cookie', 'turnir_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ ok: true });
});

// Protect everything below
router.use(requireAdmin);

router.get('/me', (req, res) => {
  res.json({ admin: req.admin });
});

router.get('/dashboard', async (_req, res) => {
  try {
    const [data, settings, visitsRes] = await Promise.all([
      getEnrichedData(),
      getSettingsMap(),
      db.query(
        'SELECT id, visitor_id, path, device, browser, os, referrer, ip_hash, created_at FROM visits ORDER BY id DESC LIMIT 2000'
      ),
    ]);

    const visits = visitsRes.rows;
    const now = Date.now();
    const todayKey = new Date().toISOString().slice(0, 10);
    const fifteenMinAgo = now - 15 * 60 * 1000;

    const uniqueVisitors = new Set();
    const todayVisitors = new Set();
    const activeVisitors = new Set();
    let todayVisits = 0;

    const byDevice = { mobile: 0, desktop: 0, tablet: 0 };
    const byBrowser = {};
    const byOs = {};
    const byPage = {};
    const dailyMap = {};

    // Prepare last 7 days buckets
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now - i * 86400000).toISOString().slice(0, 10);
      dailyMap[d] = { date: d, views: 0, uniques: new Set() };
    }

    for (const v of visits) {
      uniqueVisitors.add(v.visitor_id);
      const vDate = String(v.created_at || '').slice(0, 10);
      const vTs = Date.parse(v.created_at || '') || 0;

      if (vDate === todayKey) {
        todayVisits += 1;
        todayVisitors.add(v.visitor_id);
      }
      if (vTs >= fifteenMinAgo) {
        activeVisitors.add(v.visitor_id);
      }

      if (byDevice[v.device] !== undefined) byDevice[v.device] += 1;
      else byDevice.desktop += 1;

      byBrowser[v.browser || 'Other'] = (byBrowser[v.browser || 'Other'] || 0) + 1;
      byOs[v.os || 'Other'] = (byOs[v.os || 'Other'] || 0) + 1;
      byPage[v.path || '/'] = (byPage[v.path || '/'] || 0) + 1;

      if (dailyMap[vDate]) {
        dailyMap[vDate].views += 1;
        dailyMap[vDate].uniques.add(v.visitor_id);
      }
    }

    const totalCountRow = await db.one('SELECT COUNT(*) AS cnt FROM visits');
    const totalVisits = Number(totalCountRow?.cnt || visits.length);

    const dailySeries = Object.values(dailyMap).map((d) => ({
      date: d.date,
      views: d.views,
      unique: d.uniques.size,
    }));

    const topPages = Object.entries(byPage)
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const topBrowsers = Object.entries(byBrowser)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const topOs = Object.entries(byOs)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    res.json({
      analytics: {
        totalVisits,
        uniqueVisitors: uniqueVisitors.size,
        todayVisits,
        todayUnique: todayVisitors.size,
        activeNow: activeVisitors.size,
        byDevice,
        topPages,
        topBrowsers,
        topOs,
        dailySeries,
        recentVisits: visits.slice(0, 40),
      },
      summary: data.summary,
      groups: data.groups,
      teams: data.teams,
      standings: data.standings,
      matches: data.matches,
      topScorers: data.topScorers,
      settings,
      dbDialect: db.dialect,
    });
  } catch (err) {
    console.error('[ADMIN /dashboard]', err);
    res.status(500).json({ error: 'Admin ma’lumotlarini yuklashda xatolik' });
  }
});

// Create match
router.post('/matches', async (req, res) => {
  try {
    const {
      stage = 'group',
      round_name = '1-tur',
      bracket_slot = '',
      group_id = null,
      home_team_id = null,
      away_team_id = null,
      home_placeholder = '',
      away_placeholder = '',
      home_score = null,
      away_score = null,
      home_penalties = null,
      away_penalties = null,
      status = 'scheduled',
      live_minute = '',
      match_date,
      match_time,
      venue = '48-maktab, Stadium',
      referee = '',
      note = '',
    } = req.body || {};

    if (!match_date || !match_time) {
      return res.status(400).json({ error: 'Sana va vaqt kiritilishi shart' });
    }

    const row = await db.one(
      `INSERT INTO matches
       (stage, round_name, bracket_slot, group_id, home_team_id, away_team_id,
        home_placeholder, away_placeholder, home_score, away_score,
        home_penalties, away_penalties, status, live_minute,
        match_date, match_time, venue, referee, note, sort_order, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,999,$20)
       RETURNING id`,
      [
        stage,
        round_name,
        bracket_slot,
        group_id ? Number(group_id) : null,
        home_team_id ? Number(home_team_id) : null,
        away_team_id ? Number(away_team_id) : null,
        home_placeholder,
        away_placeholder,
        home_score === '' || home_score === null ? null : Number(home_score),
        away_score === '' || away_score === null ? null : Number(away_score),
        home_penalties === '' || home_penalties === null ? null : Number(home_penalties),
        away_penalties === '' || away_penalties === null ? null : Number(away_penalties),
        status,
        live_minute,
        match_date,
        match_time,
        venue,
        referee,
        note,
        new Date().toISOString(),
      ]
    );

    res.status(201).json({ id: Number(row.id) });
  } catch (err) {
    console.error('[ADMIN POST /matches]', err);
    res.status(500).json({ error: 'O‘yin yaratishda xatolik' });
  }
});

// Update match
router.put('/matches/:id', async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) return res.status(400).json({ error: 'Noto‘g‘ri ID' });

    const existing = await db.one('SELECT * FROM matches WHERE id = $1', [id]);
    if (!existing) return res.status(404).json({ error: 'O‘yin topilmadi' });

    const b = req.body || {};
    const numOrNull = (val, fallback) => {
      if (val === undefined) return fallback;
      if (val === '' || val === null) return null;
      const n = Number(val);
      return Number.isFinite(n) ? n : fallback;
    };

    const nextStatus = b.status ?? existing.status;
    let homeScore = numOrNull(b.home_score, existing.home_score);
    let awayScore = numOrNull(b.away_score, existing.away_score);

    // If switched to live/finished and scores were null, default to 0:0
    if ((nextStatus === 'live' || nextStatus === 'finished') && homeScore === null && awayScore === null) {
      homeScore = 0;
      awayScore = 0;
    }

    await db.query(
      `UPDATE matches SET
        stage = $1,
        round_name = $2,
        bracket_slot = $3,
        group_id = $4,
        home_team_id = $5,
        away_team_id = $6,
        home_placeholder = $7,
        away_placeholder = $8,
        home_score = $9,
        away_score = $10,
        home_penalties = $11,
        away_penalties = $12,
        status = $13,
        live_minute = $14,
        match_date = $15,
        match_time = $16,
        venue = $17,
        referee = $18,
        note = $19,
        updated_at = $20
      WHERE id = $21`,
      [
        b.stage ?? existing.stage,
        b.round_name ?? existing.round_name,
        b.bracket_slot ?? existing.bracket_slot,
        numOrNull(b.group_id, existing.group_id),
        numOrNull(b.home_team_id, existing.home_team_id),
        numOrNull(b.away_team_id, existing.away_team_id),
        b.home_placeholder ?? existing.home_placeholder,
        b.away_placeholder ?? existing.away_placeholder,
        homeScore,
        awayScore,
        numOrNull(b.home_penalties, existing.home_penalties),
        numOrNull(b.away_penalties, existing.away_penalties),
        nextStatus,
        b.live_minute ?? existing.live_minute,
        b.match_date ?? existing.match_date,
        b.match_time ?? existing.match_time,
        b.venue ?? existing.venue,
        b.referee ?? existing.referee,
        b.note ?? existing.note,
        new Date().toISOString(),
        id,
      ]
    );

    res.json({ ok: true });
  } catch (err) {
    console.error('[ADMIN PUT /matches/:id]', err);
    res.status(500).json({ error: 'O‘yinni yangilashda xatolik' });
  }
});

// Delete ALL matches & events (groups, teams & settings preserved)
router.delete('/matches', async (_req, res) => {
  try {
    await db.query('DELETE FROM match_events');
    const info = await db.query('DELETE FROM matches');
    res.json({ ok: true, deleted: info.rowCount ?? 0 });
  } catch (err) {
    console.error('[ADMIN DELETE /matches]', err);
    res.status(500).json({ error: 'Barcha o‘yinlarni o‘chirishda xatolik' });
  }
});

// Delete match
router.delete('/matches/:id', async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    await db.query('DELETE FROM matches WHERE id = $1', [id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[ADMIN DELETE /matches/:id]', err);
    res.status(500).json({ error: 'O‘yinni o‘chirishda xatolik' });
  }
});

// Add match event (goal / penalty / yellow_card / red_card)
router.post('/matches/:id/events', async (req, res) => {
  try {
    const matchId = Number.parseInt(req.params.id, 10);
    const {
      team_id,
      player_name,
      event_type = 'goal',
      minute = null,
      auto_sync_score = true,
    } = req.body || {};

    if (!team_id || !String(player_name || '').trim()) {
      return res.status(400).json({ error: 'Jamoa va futbolchi ismini kiriting' });
    }

    const match = await db.one('SELECT * FROM matches WHERE id = $1', [matchId]);
    if (!match) return res.status(404).json({ error: 'O‘yin topilmadi' });

    const inserted = await db.one(
      `INSERT INTO match_events (match_id, team_id, player_name, event_type, minute, created_at)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [
        matchId,
        Number(team_id),
        String(player_name).trim(),
        event_type,
        minute === '' || minute === null ? null : Number(minute),
        new Date().toISOString(),
      ]
    );

    // Optional automatic score increment on goal/penalty
    if (auto_sync_score && (event_type === 'goal' || event_type === 'penalty')) {
      const hs = match.home_score === null ? 0 : Number(match.home_score);
      const as = match.away_score === null ? 0 : Number(match.away_score);
      const isHome = Number(team_id) === Number(match.home_team_id);
      const isAway = Number(team_id) === Number(match.away_team_id);
      if (isHome) {
        await db.query(
          'UPDATE matches SET home_score = $1, away_score = $2, updated_at = $3 WHERE id = $4',
          [hs + 1, as, new Date().toISOString(), matchId]
        );
      } else if (isAway) {
        await db.query(
          'UPDATE matches SET home_score = $1, away_score = $2, updated_at = $3 WHERE id = $4',
          [hs, as + 1, new Date().toISOString(), matchId]
        );
      }
    }

    res.status(201).json({ id: Number(inserted.id) });
  } catch (err) {
    console.error('[ADMIN POST /events]', err);
    res.status(500).json({ error: 'Hodisa qo‘shishda xatolik' });
  }
});

// Delete match event
router.delete('/events/:eventId', async (req, res) => {
  try {
    const eventId = Number.parseInt(req.params.eventId, 10);
    const syncScore = req.query.syncScore !== 'false';
    const ev = await db.one('SELECT * FROM match_events WHERE id = $1', [eventId]);
    if (!ev) return res.status(404).json({ error: 'Hodisa topilmadi' });

    await db.query('DELETE FROM match_events WHERE id = $1', [eventId]);

    if (syncScore && (ev.event_type === 'goal' || ev.event_type === 'penalty')) {
      const match = await db.one('SELECT * FROM matches WHERE id = $1', [ev.match_id]);
      if (match) {
        const isHome = Number(ev.team_id) === Number(match.home_team_id);
        const isAway = Number(ev.team_id) === Number(match.away_team_id);
        if (isHome && Number(match.home_score || 0) > 0) {
          await db.query('UPDATE matches SET home_score = $1, updated_at = $2 WHERE id = $3', [
            Number(match.home_score) - 1,
            new Date().toISOString(),
            match.id,
          ]);
        } else if (isAway && Number(match.away_score || 0) > 0) {
          await db.query('UPDATE matches SET away_score = $1, updated_at = $2 WHERE id = $3', [
            Number(match.away_score) - 1,
            new Date().toISOString(),
            match.id,
          ]);
        }
      }
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('[ADMIN DELETE /events/:eventId]', err);
    res.status(500).json({ error: 'Hodisani o‘chirishda xatolik' });
  }
});

// ==================== GROUPS CRUD (Full Production Control) ====================
router.post('/groups', async (req, res) => {
  try {
    const rawName = String(req.body?.name || '').trim();
    const rawCode = String(req.body?.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (!rawName || !rawCode) {
      return res.status(400).json({ error: 'Guruh nomi va kodini kiriting (mas: D, Гурӯҳи Д)' });
    }
    const maxRow = await db.one('SELECT COALESCE(MAX(sort_order), 0) AS mx FROM groups');
    const row = await db.one(
      'INSERT INTO groups (code, name, sort_order) VALUES ($1, $2, $3) RETURNING id',
      [rawCode, rawName, Number(maxRow?.mx || 0) + 1]
    );
    res.status(201).json({ id: Number(row.id) });
  } catch (err) {
    if (String(err.message || '').toLowerCase().includes('unique')) {
      return res.status(409).json({ error: 'Bu kodli guruh allaqachon mavjud' });
    }
    console.error('[ADMIN POST /groups]', err);
    res.status(500).json({ error: 'Guruh yaratishda xatolik' });
  }
});

router.put('/groups/:id', async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const existing = await db.one('SELECT * FROM groups WHERE id = $1', [id]);
    if (!existing) return res.status(404).json({ error: 'Guruh topilmadi' });
    const name = String(req.body?.name ?? existing.name).trim();
    const code = String(req.body?.code ?? existing.code)
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    if (!name || !code) return res.status(400).json({ error: 'Nomi va kodi bo‘sh bo‘lmasin' });
    await db.query('UPDATE groups SET name = $1, code = $2 WHERE id = $3', [name, code, id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[ADMIN PUT /groups/:id]', err);
    res.status(500).json({ error: 'Guruhni yangilashda xatolik' });
  }
});

router.delete('/groups/:id', async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    await db.query("DELETE FROM matches WHERE stage = 'group' AND group_id = $1", [id]);
    await db.query('DELETE FROM groups WHERE id = $1', [id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[ADMIN DELETE /groups/:id]', err);
    res.status(500).json({ error: 'Guruhni o‘chirishda xatolik' });
  }
});

// Auto-generate missing round-robin matches for a group
router.post('/groups/:id/generate-fixtures', async (req, res) => {
  try {
    const groupId = Number.parseInt(req.params.id, 10);
    const group = await db.one('SELECT * FROM groups WHERE id = $1', [groupId]);
    if (!group) return res.status(404).json({ error: 'Guruh topilmadi' });

    const teamsRes = await db.query(
      'SELECT id, name FROM teams WHERE group_id = $1 ORDER BY sort_order ASC, id ASC',
      [groupId]
    );
    const gTeams = teamsRes.rows;
    if (gTeams.length < 2) {
      return res.status(400).json({ error: 'Taqvim tuzish uchun kamida 2 ta jamoa kerak' });
    }

    const existingRes = await db.query(
      'SELECT home_team_id, away_team_id FROM matches WHERE stage = $1 AND group_id = $2',
      ['group', groupId]
    );
    const existingPairs = new Set();
    for (const m of existingRes.rows) {
      if (m.home_team_id && m.away_team_id) {
        const a = Number(m.home_team_id);
        const b = Number(m.away_team_id);
        existingPairs.add(a < b ? `${a}:${b}` : `${b}:${a}`);
      }
    }

    const startDate = String(req.body?.start_date || new Date().toISOString().slice(0, 10));
    const [sy, sm, sd] = startDate.split('-').map(Number);
    const addDaysLocal = (offset) =>
      new Date(Date.UTC(sy, (sm || 1) - 1, (sd || 1) + offset)).toISOString().slice(0, 10);

    const arr = gTeams.map((t) => Number(t.id));
    if (arr.length % 2 === 1) arr.push(null);
    const n = arr.length;
    const timeSlots = ['14:00', '15:00', '16:00', '17:00'];
    const now = new Date().toISOString();
    let created = 0;

    for (let r = 0; r < n - 1; r++) {
      for (let i = 0; i < n / 2; i++) {
        const a = arr[i];
        const b = arr[n - 1 - i];
        if (a === null || b === null) continue;
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        if (existingPairs.has(key)) continue;
        existingPairs.add(key);

        const homeId = r % 2 === 0 ? a : b;
        const awayId = r % 2 === 0 ? b : a;
        await db.query(
          `INSERT INTO matches
           (stage, round_name, group_id, home_team_id, away_team_id, status, match_date, match_time, venue, sort_order, updated_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [
            'group',
            `${r + 1}-tur`,
            groupId,
            homeId,
            awayId,
            'scheduled',
            addDaysLocal(r),
            timeSlots[created % timeSlots.length],
            '48-maktab, Stadium',
            500 + created,
            now,
          ]
        );
        created += 1;
      }
      arr.splice(1, 0, arr.pop());
    }

    res.json({ ok: true, created });
  } catch (err) {
    console.error('[ADMIN POST /groups/:id/generate-fixtures]', err);
    res.status(500).json({ error: 'Taqvim yaratishda xatolik' });
  }
});

// ==================== TEAMS CRUD (Full Production Control) ====================
router.post('/teams', async (req, res) => {
  try {
    const groupId = Number.parseInt(req.body?.group_id, 10);
    const name = String(req.body?.name || '').trim();
    const shortName =
      String(req.body?.short_name || '')
        .trim()
        .slice(0, 4) ||
      name.replace(/\s+/g, '').slice(0, 3).toUpperCase();
    const color = String(req.body?.accent_color || '#0B63F6').trim();
    const captain = String(req.body?.captain || '').trim();

    if (!Number.isFinite(groupId) || !name) {
      return res.status(400).json({ error: 'Guruh va jamoa nomini kiriting' });
    }
    const maxRow = await db.one(
      'SELECT COALESCE(MAX(sort_order), 0) AS mx FROM teams WHERE group_id = $1',
      [groupId]
    );
    const row = await db.one(
      `INSERT INTO teams (group_id, name, short_name, accent_color, captain, note, sort_order)
       VALUES ($1,$2,$3,$4,$5,'',$6) RETURNING id`,
      [groupId, name, shortName, color, captain, Number(maxRow?.mx || 0) + 1]
    );
    res.status(201).json({ id: Number(row.id) });
  } catch (err) {
    console.error('[ADMIN POST /teams]', err);
    res.status(500).json({ error: 'Jamoa qo‘shishda xatolik' });
  }
});

// Update team (supports moving between groups!)
router.put('/teams/:id', async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const existing = await db.one('SELECT * FROM teams WHERE id = $1', [id]);
    if (!existing) return res.status(404).json({ error: 'Jamoa topilmadi' });
    const b = req.body || {};

    await db.query(
      `UPDATE teams SET group_id = $1, name = $2, short_name = $3, accent_color = $4, captain = $5, note = $6
       WHERE id = $7`,
      [
        b.group_id ? Number(b.group_id) : existing.group_id,
        String(b.name ?? existing.name).trim(),
        String(b.short_name ?? existing.short_name).trim().slice(0, 6),
        b.accent_color ?? existing.accent_color,
        b.captain ?? existing.captain,
        b.note ?? existing.note,
        id,
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('[ADMIN PUT /teams/:id]', err);
    res.status(500).json({ error: 'Jamoani yangilashda xatolik' });
  }
});

router.delete('/teams/:id', async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    await db.query('DELETE FROM teams WHERE id = $1', [id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('[ADMIN DELETE /teams/:id]', err);
    res.status(500).json({ error: 'Jamoani o‘chirishda xatolik' });
  }
});

// Update settings
router.put('/settings', async (req, res) => {
  try {
    const payload = req.body || {};
    const now = new Date().toISOString();
    for (const [key, value] of Object.entries(payload)) {
      if (typeof key !== 'string' || !key.trim()) continue;
      const existing = await db.one('SELECT key FROM settings WHERE key = $1', [key]);
      if (existing) {
        await db.query('UPDATE settings SET value = $1, updated_at = $2 WHERE key = $3', [
          String(value ?? ''),
          now,
          key,
        ]);
      } else {
        await db.query('INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, $3)', [
          key,
          String(value ?? ''),
          now,
        ]);
      }
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('[ADMIN PUT /settings]', err);
    res.status(500).json({ error: 'Sozlamalarni saqlashda xatolik' });
  }
});

// Auto-seed playoff bracket from top 2 of each group & advance winners
router.post('/playoff/sync', async (_req, res) => {
  try {
    const data = await getEnrichedData();
    const standingsByCode = new Map(data.standings.map((g) => [g.code, g.rows]));
    const slotMap = new Map(
      data.matches.filter((m) => m.bracket_slot).map((m) => [m.bracket_slot, m])
    );

    const getTeamId = (code, rankIdx) => standingsByCode.get(code)?.[rankIdx]?.team_id || null;
    const getWinner = (m) => {
      if (!m || m.status !== 'finished') return null;
      if (m.home_score == null || m.away_score == null) return null;
      if (m.home_score > m.away_score) return { winner: m.home_team_id, loser: m.away_team_id };
      if (m.away_score > m.home_score) return { winner: m.away_team_id, loser: m.home_team_id };
      if (m.home_penalties != null && m.away_penalties != null) {
        if (m.home_penalties > m.away_penalties) return { winner: m.home_team_id, loser: m.away_team_id };
        if (m.away_penalties > m.home_penalties) return { winner: m.away_team_id, loser: m.home_team_id };
      }
      return null;
    };

    const now = new Date().toISOString();
    const qfPairs = [
      ['QF1', getTeamId('A', 0), getTeamId('B', 1)],
      ['QF2', getTeamId('C', 0), getTeamId('D', 1)],
      ['QF3', getTeamId('B', 0), getTeamId('A', 1)],
      ['QF4', getTeamId('D', 0), getTeamId('C', 1)],
    ];

    for (const [slot, homeId, awayId] of qfPairs) {
      const m = slotMap.get(slot);
      if (m && m.status === 'scheduled') {
        await db.query(
          'UPDATE matches SET home_team_id = $1, away_team_id = $2, updated_at = $3 WHERE id = $4',
          [homeId, awayId, now, m.id]
        );
      }
    }

    // Advance QF -> SF
    const qf1 = getWinner(slotMap.get('QF1'));
    const qf2 = getWinner(slotMap.get('QF2'));
    const qf3 = getWinner(slotMap.get('QF3'));
    const qf4 = getWinner(slotMap.get('QF4'));

    const sf1Match = slotMap.get('SF1');
    if (sf1Match && sf1Match.status === 'scheduled' && (qf1 || qf2)) {
      await db.query(
        'UPDATE matches SET home_team_id = $1, away_team_id = $2, updated_at = $3 WHERE id = $4',
        [qf1?.winner || sf1Match.home_team_id, qf2?.winner || sf1Match.away_team_id, now, sf1Match.id]
      );
    }

    const sf2Match = slotMap.get('SF2');
    if (sf2Match && sf2Match.status === 'scheduled' && (qf3 || qf4)) {
      await db.query(
        'UPDATE matches SET home_team_id = $1, away_team_id = $2, updated_at = $3 WHERE id = $4',
        [qf3?.winner || sf2Match.home_team_id, qf4?.winner || sf2Match.away_team_id, now, sf2Match.id]
      );
    }

    // Advance SF -> Final & 3rd Place
    const sf1Res = getWinner(sf1Match);
    const sf2Res = getWinner(sf2Match);

    const tpMatch = slotMap.get('TP');
    if (tpMatch && tpMatch.status === 'scheduled' && (sf1Res || sf2Res)) {
      await db.query(
        'UPDATE matches SET home_team_id = $1, away_team_id = $2, updated_at = $3 WHERE id = $4',
        [sf1Res?.loser || tpMatch.home_team_id, sf2Res?.loser || tpMatch.away_team_id, now, tpMatch.id]
      );
    }

    const finalMatch = slotMap.get('FINAL');
    if (finalMatch && finalMatch.status === 'scheduled' && (sf1Res || sf2Res)) {
      await db.query(
        'UPDATE matches SET home_team_id = $1, away_team_id = $2, updated_at = $3 WHERE id = $4',
        [sf1Res?.winner || finalMatch.home_team_id, sf2Res?.winner || finalMatch.away_team_id, now, finalMatch.id]
      );
    }

    res.json({ ok: true });
  } catch (err) {
    console.error('[ADMIN POST /playoff/sync]', err);
    res.status(500).json({ error: 'Pley-off setkasini yangilashda xatolik' });
  }
});

// Clear demo scores & events while preserving all 4 groups, 19 teams & fixtures
router.post('/reset-scores', async (_req, res) => {
  try {
    await db.query('DELETE FROM match_events');
    await db.query(
      `UPDATE matches SET
        home_score = NULL,
        away_score = NULL,
        home_penalties = NULL,
        away_penalties = NULL,
        status = 'scheduled',
        live_minute = '',
        updated_at = $1`,
      [new Date().toISOString()]
    );
    await db.query(
      `UPDATE matches SET home_team_id = NULL, away_team_id = NULL WHERE stage != 'group'`
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('[ADMIN POST /reset-scores]', err);
    res.status(500).json({ error: 'Natijalarni tozalashda xatolik' });
  }
});

export default router;
