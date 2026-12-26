import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { connectDb, db } from './db.js';
import { runMigrations } from './schema.js';
import { seedIfEmpty } from './seed.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

const app = express();

// Required on Render / reverse proxies so x-forwarded-for works accurately
app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

if (!config.isProduction) {
  app.use(
    cors({
      origin: config.corsOrigin,
      credentials: true,
    })
  );
}

app.use(express.json({ limit: '1mb' }));

// API routes
app.use('/api', publicRoutes);
app.use('/api/admin', adminRoutes);

// Serve built React app in production (or whenever client/dist exists)
const hasClientBuild = fs.existsSync(path.join(config.clientDistDir, 'index.html'));
if (hasClientBuild) {
  app.use(express.static(config.clientDistDir, { maxAge: '1h' }));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    res.sendFile(path.join(config.clientDistDir, 'index.html'));
  });
} else {
  app.get('/', (_req, res) => {
    res.json({
      service: 'Qishloq Futbol Turniri API',
      status: 'running',
      note: 'Client build topilmadi. Development rejimida `npm run dev` ni ishga tushiring.',
    });
  });
}

async function start() {
  if (config.isProduction && config.usingDefaultSecret) {
    console.warn('[WARN] JWT_SECRET env variable is not set! Configure it on Render.');
  }

  await connectDb();
  await runMigrations();
  await seedIfEmpty();

  const server = app.listen(config.port, '0.0.0.0', () => {
    console.log(
      `[SERVER] Listening on http://localhost:${config.port} (${config.nodeEnv}, DB: ${db.dialect})`
    );
  });

  const shutdown = async () => {
    console.log('[SERVER] Shutting down...');
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('[FATAL] Failed to start server:', err);
  process.exit(1);
});
