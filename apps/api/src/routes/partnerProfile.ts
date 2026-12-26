import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { createSupabaseAuthClient, getSupabaseAdmin } from '../config/supabase.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { dataStore } from '../services/dataStore.js';

// Mounted inside adminRouter, so requireAuth has already run.
export const partnerProfileRouter = Router();

const CATEGORY_MAP = { Universities: 'education', Industry: 'corporates', Community: 'ngo', Government: 'ngo' } as const;

async function ownAccount(req: Request, res: Response) {
  const sb = getSupabaseAdmin();
  if (!sb) {
    res.status(503).json({ error: 'Supabase is not configured.' });
    return null;
  }
  if (req.user!.role !== 'partner') {
    res.status(403).json({ error: 'Only partners can use this page.' });
    return null;
  }
  const { data } = await sb
    .from('partner_accounts')
    .select('partner_id, email, auth_user_id')
    .eq('email', req.user!.email.toLowerCase())
    .maybeSingle();
  if (!data) {
    res.status(404).json({ error: 'No partner profile is linked to this account. Contact the HiiVE admin.' });
    return null;
  }
  return { sb, partnerId: String(data.partner_id), email: String(data.email), authUserId: String(data.auth_user_id) };
}

partnerProfileRouter.get('/partner-profile', async (req, res) => {
  const acc = await ownAccount(req, res);
  if (!acc) return;
  const { data: p, error } = await acc.sb.from('site_partners').select('*').eq('id', acc.partnerId).single();
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  const { data: auth } = await acc.sb.auth.admin.getUserById(acc.authUserId);
  res.json({
    name: p.name,
    email: acc.email,
    category: auth.user?.user_metadata?.partnerCategory || 'Industry',
    description: p.description_en || '',
    url: p.url || '',
    logo: p.logo || '',
  });
});

partnerProfileRouter.post('/partner-profile/logo-url', async (req, res) => {
  const acc = await ownAccount(req, res);
  if (!acc) return;
  const ext = req.body?.type === 'image/png' ? 'png' : req.body?.type === 'image/jpeg' ? 'jpg' : null;
  if (!ext) {
    res.status(400).json({ error: 'Logo must be a PNG or JPG.' });
    return;
  }
  const path = `${acc.partnerId}-${Date.now()}.${ext}`;
  const { data, error } = await acc.sb.storage.from('partner-logos').createSignedUploadUrl(path);
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ path, token: data.token });
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  category: z.enum(['Universities', 'Industry', 'Community', 'Government']),
  description: z.string().trim().max(600),
  url: z.string().trim().max(300).url().regex(/^https?:\/\//i),
  logoPath: z.string().optional(),
});

partnerProfileRouter.patch('/partner-profile', async (req, res) => {
  const acc = await ownAccount(req, res);
  if (!acc) return;
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Check the name, description and website link (must start with https://).' });
    return;
  }
  const { name, category, description, url, logoPath } = parsed.data;

  const { data: auth, error: authErr } = await acc.sb.auth.admin.getUserById(acc.authUserId);
  if (authErr || !auth.user) {
    res.status(500).json({ error: 'Could not load your account.' });
    return;
  }
  const meta = auth.user.user_metadata || {};
  const { data: current } = await acc.sb.from('site_partners').select('description_en').eq('id', acc.partnerId).single();

  const changes: Record<string, string> = { name, url };
  if (description !== current?.description_en) Object.assign(changes, { description_en: description, description_mr: '' });
  // Keep a category the admin may have set, unless the partner changes theirs.
  if (category !== meta.partnerCategory) changes.category = CATEGORY_MAP[category];
  if (logoPath) {
    const prefix = `${acc.partnerId}-`;
    if (!logoPath.startsWith(prefix) || !/^\d+\.(png|jpg)$/.test(logoPath.slice(prefix.length))) {
      res.status(400).json({ error: 'Invalid logo file.' });
      return;
    }
    changes.logo = acc.sb.storage.from('partner-logos').getPublicUrl(logoPath).data.publicUrl;
  }

  const { error } = await acc.sb.from('site_partners').update(changes).eq('id', acc.partnerId);
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  await acc.sb.auth.admin.updateUserById(acc.authUserId, {
    user_metadata: { ...meta, name, partnerCategory: category },
  });
  req.user!.name = name;
  req.user!.partnerCategory = category;
  const stored = dataStore.getState().users.find((u) => u.id === req.user!.id);
  if (stored) Object.assign(stored, { name, partnerCategory: category });
  dataStore.logAudit(req.user!.id, 'Updated partner profile', acc.partnerId);
  res.json({ ok: true, logo: changes.logo });
});

partnerProfileRouter.post('/partner-profile/password', authLimiter, async (req, res) => {
  const acc = await ownAccount(req, res);
  if (!acc) return;
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }
  const authSb = createSupabaseAuthClient();
  if (!authSb) {
    res.status(503).json({ error: 'Supabase Auth is not configured.' });
    return;
  }
  const { data, error } = await authSb.auth.signInWithPassword({ email: acc.email, password: currentPassword });
  if (error || data.user?.id !== acc.authUserId) {
    res.status(400).json({ error: 'Current password is not correct.' });
    return;
  }
  const { error: updErr } = await acc.sb.auth.admin.updateUserById(acc.authUserId, { password: newPassword });
  if (updErr) {
    res.status(500).json({ error: updErr.message });
    return;
  }
  dataStore.logAudit(req.user!.id, 'Changed password', '');
  res.json({ ok: true });
});


