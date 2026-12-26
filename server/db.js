import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';

let pgPool = null;
let sqliteDb = null;

function convertPgParamsToSqlite(sql, params = []) {
  const orderedParams = [];
  const converted = sql.replace(/\$(\d+)/g, (_, indexStr) => {
    const idx = Number.parseInt(indexStr, 10) - 1;
    orderedParams.push(normalizeSqliteParam(params[idx]));
    return '?';
  });
  return { sql: converted, params: orderedParams };
}

function normalizeSqliteParam(val) {
  if (val === undefined) return null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (val instanceof Date) return val.toISOString();
  return val;
}

function normalizeRow(row) {
  if (!row) return null;
  return { ...row };
}

export async function connectDb() {
  if (config.isPostgres) {
    const { default: pg } = await import('pg');
    const useSsl =
      config.isProduction ||
      /render\.com|sslmode=require|amazonaws\.com|neon\.tech|supabase/i.test(
        config.databaseUrl
      );

    pgPool = new pg.Pool({
      connectionString: config.databaseUrl,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30000,
    });
    await pgPool.query('SELECT 1');
    console.log('[DB] PostgreSQL connected (production mode)');
    return;
  }

  // Local SQLite via Node built-in node:sqlite (zero native compilation)
  const dir = path.dirname(config.sqlitePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const { DatabaseSync } = await import('node:sqlite');
  sqliteDb = new DatabaseSync(config.sqlitePath);
  sqliteDb.exec('PRAGMA foreign_keys = ON;');
  sqliteDb.exec('PRAGMA journal_mode = WAL;');
  console.log(`[DB] SQLite ready at ${config.sqlitePath}`);
}

export const db = {
  isPostgres: config.isPostgres,
  dialect: config.isPostgres ? 'postgres' : 'sqlite',

  async exec(sql) {
    if (config.isPostgres) {
      await pgPool.query(sql);
      return;
    }
    sqliteDb.exec(sql);
  },

  async query(sql, params = []) {
    if (config.isPostgres) {
      const res = await pgPool.query(sql, params);
      return { rows: res.rows, rowCount: res.rowCount ?? res.rows.length };
    }
    const { sql: sqliteSql, params: sqliteParams } = convertPgParamsToSqlite(sql, params);
    const trimmed = sqliteSql.trim().toUpperCase();
    const hasReturning = /\bRETURNING\b/i.test(sqliteSql);
    const isRead = trimmed.startsWith('SELECT') || trimmed.startsWith('WITH') || hasReturning;

    const stmt = sqliteDb.prepare(sqliteSql);
    if (isRead) {
      const rows = stmt.all(...sqliteParams).map(normalizeRow);
      return { rows, rowCount: rows.length };
    }
    const info = stmt.run(...sqliteParams);
    return { rows: [], rowCount: Number(info.changes || 0), lastInsertRowid: info.lastInsertRowid };
  },

  async one(sql, params = []) {
    const res = await this.query(sql, params);
    return res.rows[0] || null;
  },

  async close() {
    if (pgPool) {
      await pgPool.end();
      pgPool = null;
    }
    if (sqliteDb) {
      sqliteDb.close();
      sqliteDb = null;
    }
  },
};
