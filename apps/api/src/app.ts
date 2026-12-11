import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import * as pinoHttpPkg from 'pino-http';
import { env } from './config/env.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';
import { adminRouter } from './routes/admin.js';

const pinoHttp = (pinoHttpPkg as unknown as { default?: typeof pinoHttpPkg.pinoHttp; pinoHttp?: typeof pinoHttpPkg.pinoHttp }).default
  || pinoHttpPkg.pinoHttp;

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));
  if (pinoHttp) {
    app.use(
      pinoHttp({
        level: env.NODE_ENV === 'production' ? 'info' : 'debug',
        redact: ['req.headers.authorization', 'req.body.password', 'req.body.otp'],
      })
    );
  }

  app.use(healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/public', publicRouter);
  app.use('/api/admin', adminRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
