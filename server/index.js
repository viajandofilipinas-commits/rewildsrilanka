import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import { connectDatabase } from './config/db.js';
import { seedInitialData } from './config/seed.js';
import { validateAuthConfig } from './middleware/auth.js';
import { getUploadsDir } from './middleware/upload.js';
import { securityHeaders } from './middleware/security.js';
import { validateImageStorageConfig } from './services/imageStorage.js';
import { restoreWhatsAppQrSession } from './services/whatsappQr.js';
import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, '../dist');
const WEB_INDEX = path.join(WEB_DIR, 'index.html');
dotenv.config({ path: path.resolve(__dirname, '.env') });

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(
    cors({
      origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',') : true,
      credentials: false,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false }));
  app.use('/uploads', express.static(getUploadsDir()));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'rewildsrilanka-api', database: 'sqlite' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/admin', adminRoutes);
  app.use(express.static(WEB_DIR, { index: false }));
  app.get('/', (_req, res, next) => {
    if (!fs.existsSync(WEB_INDEX)) return next();
    return res.sendFile(WEB_INDEX, { headers: { 'Cache-Control': 'no-cache' } }, next);
  });

  app.use((err, _req, res, _next) => {
    const isConstraint = String(err.message || '').includes('SQLITE_CONSTRAINT');
    const status = err.status || (isConstraint ? 400 : 500);
    const message =
      status >= 500 && process.env.NODE_ENV === 'production'
        ? 'Internal server error.'
        : err.message || 'Internal server error.';
    res.status(status).json({ error: message });
  });

  return app;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const port = Number(process.env.PORT || 4000);
  try {
    validateAuthConfig();
    validateImageStorageConfig();
    connectDatabase();
    seedInitialData();
    const app = createApp();
    app.listen(port, () => {
      console.log(`[server] Rewild Sri Lanka API listening on http://localhost:${port}`);
      restoreWhatsAppQrSession();
    });
  } catch (err) {
    console.error('[server] Startup failed:', err);
    process.exit(1);
  }
}
