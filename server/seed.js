import { db } from './db.js';
import { config } from './config.js';
import { hashPassword } from './auth.js';

const GROUP_DATA = [
  {
    code: 'A',
    name: 'Гурӯҳи А',
    color: '#0B63F6',
    teams: [
      { name: 'Тегирмон Қ (1)', short_name: 'ТҚ1', color: '#0B63F6' },
      { name: 'Ёмонқия', short_name: 'ЁМҚ', color: '#094DB8' },
      { name: 'П. Ӯртақишлоқ', short_name: 'ПӮҚ', color: '#2563EB' },
      { name: 'Қирқарча', short_name: 'ҚРҚ', color: '#1D4ED8' },
      { name: 'Чимқӯрғон', short_name: 'ЧМҚ', color: '#0F294E' },
    ],
  },
  {
    code: 'B',
    name: 'Гурӯҳи Б',
    color: '#00A86B',
    teams: [
      { name: 'Ӯрой', short_name: 'ӮРЙ', color: '#00A86B' },
      { name: 'Камар', short_name: 'КМР', color: '#059669' },
      { name: 'Гӯрач', short_name: 'ГӮР', color: '#047857' },
      { name: 'Б. Ӯртақишлоқ', short_name: 'БӮҚ', color: '#0D9488' },
    ],
  },
  {
    code: 'C',
    name: 'Гурӯҳи С',
    color: '#0284C7',
    teams: [
      { name: 'П. Шӯрнова', short_name: 'ПШР', color: '#0284C7' },
      { name: 'Ёнақишлоқ', short_name: 'ЁНҚ', color: '#0369A1' },
      { name: 'Тегирмон Қ (2)', short_name: 'ТҚ2', color: '#0E7490' },
      { name: 'Камартош', short_name: 'КМТ', color: '#0EA5E9' },
      { name: 'Б. Ҳавзак', short_name: 'БҲВ', color: '#155E75' },
    ],
  },
  {
    code: 'D',
    name: 'Гурӯҳи Д',
    color: '#D98A00',
    teams: [
      { name: 'Чӯбот', short_name: 'ЧӮБ', color: '#D97706' },
      { name: 'Б. Шӯрнова', short_name: 'БШР', color: '#B45309' },
      { name: 'Шаршара', short_name: 'ШРШ', color: '#E53935' },
      { name: 'П. Ҳавзак', short_name: 'ПҲВ', color: '#C2410C' },
      { name: 'Шинг', short_name: 'ШНГ', color: '#9A3412' },
    ],
  },
];

// Circle method round-robin generator (returns rounds of [homeIdx, awayIdx])
function buildRoundRobin(count) {
  const arr = Array.from({ length: count }, (_, i) => i);
  if (arr.length % 2 === 1) arr.push(null); // bye
  const n = arr.length;
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a !== null && b !== null) {
        pairs.push(r % 2 === 0 ? [a, b] : [b, a]);
      }
    }
    rounds.push(pairs);
    // rotate all except first
    arr.splice(1, 0, arr.pop());
  }
  return rounds;
}

function addDays(baseDateStr, offset) {
  const [y, m, d] = baseDateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offset));
  return dt.toISOString().slice(0, 10);
}

function todayIso() {
  // Use local system date in YYYY-MM-DD
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function ensureAdminUser() {
  const existing = await db.one('SELECT id FROM admins WHERE LOWER(email) = $1', [
    config.adminEmail,
  ]);
  if (!existing) {
    await db.query(
      'INSERT INTO admins (email, password_hash, display_name, created_at) VALUES ($1, $2, $3, $4)',
      [config.adminEmail, hashPassword(config.adminPassword), 'Turnir Administratori', new Date().toISOString()]
    );
    console.log(`[SEED] Admin account created: ${config.adminEmail}`);
  }
}

export async function ensureSettings() {
  const defaults = [
    ['tournament_name', 'Qishloq Kubogi 2026'],
    ['tournament_subtitle', 'Yozgi-qishki an’anaviy qishloq futbol turniri'],
    ['current_stage', 'Guruh bosqichi'],
    ['venue_name', '48-maktab, Stadium'],
    ['venue_address', ''],
    ['organizer_name', 'Tegirmon qishloq qo‘mitasi'],
    ['organizer_phone', '+992976522727'],
    ['telegram_channel', 'https://t.me/mirzayeoffdev'],
    ['qualify_count', '2'],
    ['match_duration', '2 × 15 daqiqa'],
    ['announcement', 'Har bir o‘yin 15 daqiqadan 2 taym (jami 30 daqiqa) davom etadi. Guruhdan faqat 2 ta jamoa pley-offga chiqadi!'],
    ['rules_text', '1. O‘yin davomiyligi: 15 daqiqadan 2 taym (jami 30 daqiqa).\n2. Har bir guruhdan eng ko‘p ochko to‘plagan 2 ta jamoa chorak finalga chiqadi.\n3. Ochko teng bo‘lsa: to‘plar nisbati, urilgan gollar va o‘zaro o‘yin hisobga olinadi.\n4. G‘alaba — 3 ochko, durang — 1 ochko, mag‘lubiyat — 0 ochko.\n5. Pley-off bosqichi bitta o‘yindan iborat. Durang bo‘lsa — penaltilar seriyasi.\n6. Maydonga belgilangan vaqtdan 15 daqiqa oldin kelish majburiy.'],
  ];

  const now = new Date().toISOString();
  for (const [key, value] of defaults) {
    const existing = await db.one('SELECT key FROM settings WHERE key = $1', [key]);
    if (!existing) {
      await db.query(
        'INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, $3)',
        [key, value, now]
      );
    }
  }
}

export async function seedIfEmpty() {
  await ensureAdminUser();
  await ensureSettings();

  const groupCount = await db.one('SELECT COUNT(*) AS cnt FROM groups');
  if (Number(groupCount?.cnt || 0) > 0) {
    return;
  }

  console.log('[SEED] Seeding 4 groups, 19 teams, full schedule & initial demo results...');
  const now = new Date().toISOString();
  const baseToday = todayIso();

  // Insert groups & teams
  const groupIds = {};
  const teamIdsByGroup = {};
  const teamNamesById = {};

  for (let gi = 0; gi < GROUP_DATA.length; gi++) {
    const g = GROUP_DATA[gi];
    const gRow = await db.one(
      'INSERT INTO groups (code, name, sort_order) VALUES ($1, $2, $3) RETURNING id',
      [g.code, g.name, gi + 1]
    );
    const gid = Number(gRow.id);
    groupIds[g.code] = gid;
    teamIdsByGroup[g.code] = [];

    for (let ti = 0; ti < g.teams.length; ti++) {
      const t = g.teams[ti];
      const tRow = await db.one(
        `INSERT INTO teams (group_id, name, short_name, accent_color, sort_order)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        [gid, t.name, t.short_name, t.color, ti + 1]
      );
      const tid = Number(tRow.id);
      teamIdsByGroup[g.code].push(tid);
      teamNamesById[tid] = t.name;
    }
  }

  // Generate complete round-robin schedule for all 4 groups
  // We place finished early rounds before today, 1 live match today, and upcoming matches today & next days
  const sampleResults = [
    // dayOffset, time, groupCode, homeIdx, awayIdx, homeScore, awayScore, status, liveMinute, scorers
    // Day -3
    {
      offset: -3, time: '14:00', g: 'A', h: 0, a: 1, hs: 3, as: 1, st: 'finished',
      events: [
        [0, 'Jahongir Alimov', 'goal', 6],
        [0, 'Farrux Karimov', 'goal', 13],
        [1, 'Sardor Rasulov', 'goal', 19],
        [0, 'Jahongir Alimov', 'goal', 26],
        [1, 'Bekzod Umarov', 'yellow_card', 22],
      ],
    },
    {
      offset: -3, time: '15:30', g: 'B', h: 0, a: 1, hs: 2, as: 2, st: 'finished',
      events: [
        [0, 'Doston Sharipov', 'goal', 4],
        [1, 'Azizbek Saidov', 'goal', 11],
        [1, 'Rustam Xolmatov', 'penalty', 20],
        [0, 'Doston Sharipov', 'goal', 28],
      ],
    },
    {
      offset: -3, time: '17:00', g: 'C', h: 0, a: 1, hs: 4, as: 0, st: 'finished',
      events: [
        [0, 'Shohrux Qodirov', 'goal', 3],
        [0, 'Shohrux Qodirov', 'goal', 10],
        [0, 'Jasur Tursunov', 'goal', 18],
        [0, 'Shohrux Qodirov', 'goal', 27],
      ],
    },
    {
      offset: -3, time: '18:30', g: 'D', h: 0, a: 1, hs: 2, as: 1, st: 'finished',
      events: [
        [0, 'Umidjon Ismoilov', 'goal', 7],
        [1, 'Otabek Mirzayev', 'goal', 16],
        [0, 'Sherzod Nabiyev', 'goal', 24],
        [1, 'Dilshod To‘rayev', 'yellow_card', 28],
      ],
    },
    // Day -2
    {
      offset: -2, time: '14:00', g: 'A', h: 2, a: 3, hs: 1, as: 2, st: 'finished',
      events: [
        [2, 'Kamoliddin Rahimov', 'goal', 9],
        [3, 'Sanjar Mamatov', 'goal', 15],
        [3, 'Behruz Abdullayev', 'goal', 25],
      ],
    },
    {
      offset: -2, time: '15:30', g: 'B', h: 2, a: 3, hs: 1, as: 0, st: 'finished',
      events: [
        [2, 'Ilhomjon Yusupov', 'goal', 21],
        [3, 'Bobur Hamidov', 'yellow_card', 18],
      ],
    },
    {
      offset: -2, time: '17:00', g: 'C', h: 2, a: 3, hs: 2, as: 1, st: 'finished',
      events: [
        [2, 'Nodirbek Sobirov', 'goal', 5],
        [3, 'Temur Ergashev', 'goal', 17],
        [2, 'Nodirbek Sobirov', 'goal', 29],
      ],
    },
    {
      offset: -2, time: '18:30', g: 'D', h: 2, a: 3, hs: 3, as: 2, st: 'finished',
      events: [
        [2, 'Murodjon Hasanov', 'goal', 4],
        [3, 'Islomjon Raxmonov', 'goal', 11],
        [2, 'Murodjon Hasanov', 'goal', 19],
        [3, 'Alisher Jo‘rayev', 'goal', 23],
        [2, 'Firdavs Olimov', 'goal', 28],
      ],
    },
    // Day -1
    {
      offset: -1, time: '14:00', g: 'A', h: 0, a: 4, hs: 2, as: 0, st: 'finished',
      events: [
        [0, 'Jahongir Alimov', 'goal', 8],
        [0, 'Farrux Karimov', 'penalty', 24],
      ],
    },
    {
      offset: -1, time: '15:30', g: 'C', h: 0, a: 4, hs: 1, as: 1, st: 'finished',
      events: [
        [0, 'Shohrux Qodirov', 'goal', 12],
        [4, 'Akmaljon Nazarov', 'goal', 25],
      ],
    },
    {
      offset: -1, time: '17:00', g: 'D', h: 0, a: 4, hs: 3, as: 0, st: 'finished',
      events: [
        [0, 'Umidjon Ismoilov', 'goal', 7],
        [0, 'Umidjon Ismoilov', 'goal', 17],
        [0, 'Sherzod Nabiyev', 'goal', 26],
      ],
    },
    // Day 0 — 1 LIVE match right now (2x15 = 30 min match, currently 22')!
    {
      offset: 0, time: '15:00', g: 'A', h: 1, a: 2, hs: 2, as: 1, st: 'live', liveMinute: '22',
      events: [
        [1, 'Sardor Rasulov', 'goal', 5],
        [2, 'Kamoliddin Rahimov', 'goal', 12],
        [1, 'Bekzod Umarov', 'goal', 19],
      ],
    },
  ];

  // Track which pairs are already created
  const usedPairs = new Set();
  const pairKey = (g, a, b) => {
    const [x, y] = a < b ? [a, b] : [b, a];
    return `${g}:${x}:${y}`;
  };

  let sortOrder = 1;
  for (const s of sampleResults) {
    const gid = groupIds[s.g];
    const hId = teamIdsByGroup[s.g][s.h];
    const aId = teamIdsByGroup[s.g][s.a];
    usedPairs.add(pairKey(s.g, s.h, s.a));

    const mRow = await db.one(
      `INSERT INTO matches
       (stage, round_name, group_id, home_team_id, away_team_id, home_score, away_score,
        status, live_minute, match_date, match_time, venue, sort_order, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING id`,
      [
        'group',
        s.offset <= -2 ? '1-tur' : '2-tur',
        gid,
        hId,
        aId,
        s.hs,
        s.as,
        s.st,
        s.liveMinute || '',
        addDays(baseToday, s.offset),
        s.time,
        '48-maktab, Stadium',
        sortOrder++,
        now,
      ]
    );
    const mid = Number(mRow.id);

    for (const [teamIdx, playerName, eventType, minute] of s.events || []) {
      await db.query(
        `INSERT INTO match_events (match_id, team_id, player_name, event_type, minute, created_at)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [mid, teamIdsByGroup[s.g][teamIdx], playerName, eventType, minute, now]
      );
    }
  }

  // Fill remaining round-robin group matches as upcoming scheduled fixtures
  const remaining = [];
  for (const g of GROUP_DATA) {
    const rounds = buildRoundRobin(g.teams.length);
    rounds.forEach((pairs, rIdx) => {
      for (const [hi, ai] of pairs) {
        if (usedPairs.has(pairKey(g.code, hi, ai))) continue;
        usedPairs.add(pairKey(g.code, hi, ai));
        remaining.push({
          g: g.code,
          roundNum: rIdx + 1,
          h: hi,
          a: ai,
        });
      }
    });
  }

  // Interleave groups so every day has variety
  remaining.sort((a, b) => a.roundNum - b.roundNum || a.g.localeCompare(b.g));

  const timeSlots = ['14:00', '15:30', '17:00', '18:30'];
  remaining.forEach((item, idx) => {
    // Put 2 remaining games later today (idx 0, 1), rest across upcoming days
    const slotIdx = idx === 0 ? 2 : idx === 1 ? 3 : (idx - 2) % 4;
    const dayOffset = idx < 2 ? 0 : 1 + Math.floor((idx - 2) / 4);
    item.date = addDays(baseToday, dayOffset);
    item.time = timeSlots[slotIdx];
    item.roundLabel = `${item.roundNum}-tur`;
  });

  for (const item of remaining) {
    await db.query(
      `INSERT INTO matches
       (stage, round_name, group_id, home_team_id, away_team_id, status, match_date, match_time, venue, sort_order, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        'group',
        item.roundLabel,
        groupIds[item.g],
        teamIdsByGroup[item.g][item.h],
        teamIdsByGroup[item.g][item.a],
        'scheduled',
        item.date,
        item.time,
        '48-maktab, Stadium',
        sortOrder++,
        now,
      ]
    );
  }

  const maxDayOffset = remaining.length > 0 ? 1 + Math.floor((remaining.length - 2) / 4) : 5;

  // Create playoff bracket structure (single elimination, top 2 per group)
  const playoffTemplates = [
    { stage: 'quarterfinal', round: 'Chorak final', slot: 'QF1', hp: 'A1', ap: 'B2', offset: maxDayOffset + 2, time: '14:00' },
    { stage: 'quarterfinal', round: 'Chorak final', slot: 'QF2', hp: 'C1', ap: 'D2', offset: maxDayOffset + 2, time: '15:30' },
    { stage: 'quarterfinal', round: 'Chorak final', slot: 'QF3', hp: 'B1', ap: 'A2', offset: maxDayOffset + 2, time: '17:00' },
    { stage: 'quarterfinal', round: 'Chorak final', slot: 'QF4', hp: 'D1', ap: 'C2', offset: maxDayOffset + 2, time: '18:30' },
    { stage: 'semifinal', round: 'Yarim final', slot: 'SF1', hp: 'QF1 g‘olibi', ap: 'QF2 g‘olibi', offset: maxDayOffset + 4, time: '15:00' },
    { stage: 'semifinal', round: 'Yarim final', slot: 'SF2', hp: 'QF3 g‘olibi', ap: 'QF4 g‘olibi', offset: maxDayOffset + 4, time: '17:00' },
    { stage: 'third_place', round: '3-o‘rin uchun', slot: 'TP', hp: 'SF1 mag‘lubi', ap: 'SF2 mag‘lubi', offset: maxDayOffset + 6, time: '15:00' },
    { stage: 'final', round: 'Final', slot: 'FINAL', hp: 'SF1 g‘olibi', ap: 'SF2 g‘olibi', offset: maxDayOffset + 6, time: '17:30' },
  ];

  for (const p of playoffTemplates) {
    await db.query(
      `INSERT INTO matches
       (stage, round_name, bracket_slot, home_placeholder, away_placeholder, status, match_date, match_time, venue, sort_order, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        p.stage,
        p.round,
        p.slot,
        p.hp,
        p.ap,
        'scheduled',
        addDays(baseToday, p.offset),
        p.time,
        '48-maktab, Stadium',
        sortOrder++,
        now,
      ]
    );
  }

  console.log('[SEED] Completed: 4 groups, 19 teams, 36 group matches, 8 playoff slots.');
}
