import express, { type Request, type Response } from 'express';
import cors from 'cors';
import { clientsRouter } from './routes/clients.js';
import { invoicesRouter } from './routes/invoices.js';

export function buildApp(): express.Express {
  const app = express();

  // CORS — comma-separated origins from env, falls back to localhost:4200 in dev.
  const allowedOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:4200')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  app.use(cors({
    origin: (origin, cb) => {
      // Allow same-origin / curl (no origin) and any whitelisted origin.
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
  }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'invoice-api' });
  });

  app.use('/api/clients', clientsRouter);
  app.use('/api/invoices', invoicesRouter);

  // 404 for unknown /api routes
  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ ok: false, error: 'Not found.' });
  });

  return app;
}
