import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const databaseUrl = (process.env.DATABASE_URL || '').trim();
const isPostgres = /^postgres(ql)?:\/\//i.test(databaseUrl);

export const config = {
  rootDir: ROOT_DIR,
  clientDistDir: path.join(ROOT_DIR, 'client', 'dist'),
  port: Number.parseInt(process.env.PORT || '3001', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  databaseUrl,
  isPostgres,
  sqlitePath: process.env.SQLITE_PATH
    ? path.resolve(ROOT_DIR, process.env.SQLITE_PATH)
    : path.join(ROOT_DIR, 'data', 'tournament.sqlite'),
  jwtSecret:
    process.env.JWT_SECRET ||
    'dev-qishloq-futbol-turniri-secret-change-in-production-2026',
  adminEmail: (process.env.ADMIN_EMAIL || 'meliqulovich@gmail.com').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'MuHaMmAdRiZo',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  usingDefaultPassword: !process.env.ADMIN_PASSWORD,
  usingDefaultSecret: !process.env.JWT_SECRET,
};
