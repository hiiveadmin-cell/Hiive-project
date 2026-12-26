import { useEffect, useState, type FormEvent } from 'react';
import { apiFetch } from '../lib/api';
import { supabase } from '../lib/supabase';

interface Profile {
  name: string;
  email: string;
  category: string;
  description: string;
  url: string;
  logo: string;
}

const CATEGORIES = ['Universities', 'Industry', 'Community', 'Government'];
const NO_PASSWORD = { currentPassword: '', newPassword: '', confirm: '' };

export function PartnerProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [file, setFile] = useState<File | null>(null); const [saved, setSaved] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ ok: false, text: '' });
  const [pw, setPw] = useState(NO_PASSWORD);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState({ ok: false, text: '' });

  useEffect(() => {
    void apiFetch<Profile>('/admin/partner-profile').then((res) => {
      if (res.ok) { setProfile(res.data); setSaved(JSON.stringify(res.data)); }
      else setMsg({ ok: false, text: res.error });
    });
  }, []);

  if (!profile) return <div className="adm-panel">{msg.text || 'Loading profile...'}</div>;

  const set = (key: keyof Profile, value: string) => {
    setProfile({ ...profile, [key]: value });
    setMsg({ ok: false, text: '' });
  };

  const uploadLogo = async (f: File) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    if (f.size > 2 * 1024 * 1024) throw new Error('Logo must be 2 MB or smaller.');
    const res = await apiFetch<{ path: string; token: string }>('/admin/partner-profile/logo-url', {
      method: 'POST',
      body: JSON.stringify({ type: f.type }),
    });
    if (!res.ok) throw new Error(res.error);
    const { error } = await supabase.storage.from('partner-logos').uploadToSignedUrl(res.data.path, res.data.token, f);
    if (error) throw new Error(error.message);
    return res.data.path;
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ ok: false, text: '' });
    try {
      const logoPath = file ? await uploadLogo(file) : undefined;
      const { name, category, description, url } = profile;
      const res = await apiFetch<{ logo?: string }>('/admin/partner-profile', {
        method: 'PATCH',
        body: JSON.stringify({ name, category, description, url, logoPath }),
      });
      if (!res.ok) throw new Error(res.error);
      const next = { ...profile, logo: res.data.logo || profile.logo }; setProfile(next); setSaved(JSON.stringify(next));
      setFile(null);
      setMsg({ ok: true, text: 'Profile saved.' });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Could not save.' });
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) {
      setPwMsg({ ok: false, text: 'New passwords do not match.' });
      return;
    }
    setPwBusy(true);
    const res = await apiFetch('/admin/partner-profile/password', { method: 'POST', body: JSON.stringify(pw) });
    setPwBusy(false);
    if (!res.ok) {
      setPwMsg({ ok: false, text: res.error });
      return;
    }
    setPw(NO_PASSWORD);
    setPwMsg({ ok: true, text: 'Password changed.' });
  };

  const passwordField = (key: keyof typeof NO_PASSWORD, label: string, autoComplete: string) => (
    <div className="fld">
      <label htmlFor={key}>{label}</label>
      <input
        id={key}
        type="password"
        required
        minLength={key === 'currentPassword' ? undefined : 8}
        autoComplete={autoComplete}
        value={pw[key]}
        onChange={(e) => {
          setPw({ ...pw, [key]: e.target.value });
          setPwMsg({ ok: false, text: '' });
        }}
      />
    </div>
  );

  return (
    <div style={{ display: 'grid', gap: 16, maxWidth: 760 }}>
      <form className="adm-panel" onSubmit={save}>
        <h3>Organisation details</h3>
        {profile.logo ? (
          <img src={profile.logo} alt={`${profile.name} logo`} style={{ height: 80, maxWidth: '75%', objectFit: 'contain' }} />
        ) : (
          <p className="muted">No logo uploaded yet.</p>
        )}
        <div className="fgrid">
          <div className="fld">
            <label htmlFor="logo">Logo (PNG or JPG, max 2 MB)</label>
            <input id="logo" type="file" accept="image/png,image/jpeg" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <div className="fld">
            <label htmlFor="name">Name</label>
            <input id="name" required minLength={2} maxLength={80} value={profile.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div className="fld">
            <label htmlFor="category">Category</label>
            <select id="category" value={profile.category} onChange={(e) => set('category', e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="fld">
            <label htmlFor="email">Email (used to sign in)</label>
            <input id="email" value={profile.email} readOnly />
          </div>
          <div className="fld">
            <label htmlFor="url">Website link</label>
            <input id="url" type="url" required placeholder="https://example.com" value={profile.url} onChange={(e) => set('url', e.target.value)} />
          </div>
        </div>
        <div className="fld">
          <label htmlFor="description">Description</label>
          <textarea id="description" rows={4} maxLength={600} value={profile.description} onChange={(e) => set('description', e.target.value)} />
        </div>
        {msg.text && <div className={`adm-banner ${msg.ok ? 'ok' : 'warn'}`}>{msg.text}</div>}
        <button type="submit" className="btn btn-p btn-sm" style={{ marginTop: 12 }} disabled={busy || (!file && JSON.stringify(profile) === saved)}>{busy ? 'Saving...' : 'Save profile'}</button>
      </form>

      <form className="adm-panel" onSubmit={changePassword}>
        <h3>Change password</h3>
        <div className="fgrid">
          {passwordField('currentPassword', 'Current password', 'current-password')}
          {passwordField('newPassword', 'New password', 'new-password')}
          {passwordField('confirm', 'Confirm new password', 'new-password')}
        </div>
        {pwMsg.text && <div className={`adm-banner ${pwMsg.ok ? 'ok' : 'warn'}`}>{pwMsg.text}</div>}
        <button type="submit" className="btn btn-p btn-sm" disabled={pwBusy}>{pwBusy ? 'Changing...' : 'Change password'}</button>
      </form>
    </div>
  );
}
