import { db } from './db.js';

export async function runMigrations() {
  const idCol = db.isPostgres
    ? 'SERIAL PRIMARY KEY'
    : 'INTEGER PRIMARY KEY AUTOINCREMENT';

  await db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id ${idCol},
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL DEFAULT 'Administrator',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS groups (
      id ${idCol},
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS teams (
      id ${idCol},
      group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      accent_color TEXT NOT NULL DEFAULT '#14533C',
      captain TEXT DEFAULT '',
      note TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS matches (
      id ${idCol},
      stage TEXT NOT NULL DEFAULT 'group',
      round_name TEXT NOT NULL DEFAULT '1-tur',
      bracket_slot TEXT DEFAULT '',
      group_id INTEGER REFERENCES groups(id) ON DELETE SET NULL,
      home_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
      away_team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
      home_placeholder TEXT DEFAULT '',
      away_placeholder TEXT DEFAULT '',
      home_score INTEGER,
      away_score INTEGER,
      home_penalties INTEGER,
      away_penalties INTEGER,
      status TEXT NOT NULL DEFAULT 'scheduled',
      live_minute TEXT DEFAULT '',
      match_date TEXT NOT NULL,
      match_time TEXT NOT NULL,
      venue TEXT NOT NULL DEFAULT '48-maktab, Stadium',
      referee TEXT DEFAULT '',
      note TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS match_events (
      id ${idCol},
      match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
      team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      player_name TEXT NOT NULL,
      event_type TEXT NOT NULL DEFAULT 'goal',
      minute INTEGER,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS visits (
      id ${idCol},
      visitor_id TEXT NOT NULL,
      path TEXT NOT NULL,
      device TEXT NOT NULL DEFAULT 'mobile',
      browser TEXT NOT NULL DEFAULT 'Other',
      os TEXT NOT NULL DEFAULT 'Other',
      referrer TEXT DEFAULT '',
      user_agent TEXT DEFAULT '',
      ip_hash TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  // Safe indexes
  await db.exec(`
    CREATE INDEX IF NOT EXISTS idx_teams_group ON teams(group_id);
    CREATE INDEX IF NOT EXISTS idx_matches_stage ON matches(stage);
    CREATE INDEX IF NOT EXISTS idx_matches_status ON matches(status);
    CREATE INDEX IF NOT EXISTS idx_matches_date ON matches(match_date, match_time);
    CREATE INDEX IF NOT EXISTS idx_events_match ON match_events(match_id);
    CREATE INDEX IF NOT EXISTS idx_events_type ON match_events(event_type);
    CREATE INDEX IF NOT EXISTS idx_visits_created ON visits(created_at);
    CREATE INDEX IF NOT EXISTS idx_visits_visitor ON visits(visitor_id);
  `);
}
