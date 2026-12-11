import { Router } from 'express';
import { getSupabaseAdmin } from '../config/supabase.js';
import { checkRedisHealth } from '../services/queueService.js';

export const healthRouter = Router();

healthRouter.get('/healthz', (_req, res) => {
  res.json({ status: 'ok', service: 'hiive-api', timestamp: new Date().toISOString() });
});

healthRouter.get('/readyz', async (_req, res) => {
  const sb = getSupabaseAdmin();
  let db: 'ok' | 'demo' | 'error' = sb ? 'ok' : 'demo';
  if (sb) {
    const { error } = await sb.from('hackathons').select('id').limit(1);
    if (error) db = 'error';
  }
  const redis = await checkRedisHealth();
  const ready = db !== 'error';
  res.status(ready ? 200 : 503).json({ ready, db, redis });
});
