import { useEffect, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react';
import { AdminShell } from './AdminShell';
import { useApp } from '../../context/AppContext';
import { removePartner, savePartner, usePartners } from '../../lib/partnersStore';
import { PARTNER_CATEGORIES, type PartnerCategoryId, type PartnerEntry } from '../../lib/partnersCatalog';
import { supabase } from '../../lib/supabase';

const TYPES: Record<string, string> = {
  dbs: 'Bank',
  legrand: 'Industry partner',
  'new-partner': 'Institute',
  dbatu: 'University',
  shivaji: 'University',
  iicare: 'Foundation',
};

const field: CSSProperties = { display: 'block', width: '100%', marginBottom: 10 };

async function addPartner(name: string, category: PartnerCategoryId, url: string, description: string, file: File) {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (!/^https?:\/\//i.test(url)) throw new Error('Link must start with https:// or http://');
  if (file.size > 2 * 1024 * 1024) throw new Error('Logo must be 2 MB or smaller.');

  const id = `p-${Date.now()}`;
  const path = `${id}.${file.name.split('.').pop()}`;
  const upload = await supabase.storage.from('partner-logos').upload(path, file);
  if (upload.error) throw new Error(upload.error.message);

  const logo = supabase.storage.from('partner-logos').getPublicUrl(path).data.publicUrl;
  const { error } = await supabase.from('site_partners').insert({
    id,
    category,
    name: name.trim(),
    url: url.trim(),
    logo,
    description_en: description.trim(),
    sort: Math.floor(Date.now() / 1000),
  });
  if (error) throw new Error(error.message);
}

async function deletePartner(partner: PartnerEntry) {
  await removePartner(partner.id);
  const path = partner.logo.split('/partner-logos/')[1];
  if (path && supabase) await supabase.storage.from('partner-logos').remove([path]);
}

function Modal({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(10,26,51,.5)', display: 'grid', placeItems: 'center', padding: 16 }}>
      <div className="adm-panel" role="dialog" aria-label={label} style={{ width: '100%', maxWidth: 460, maxHeight: '90vh', overflowY: 'auto' }}>
        {children}
      </div>
    </div>
  );
}

function useAction(done: () => Promise<void>) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setErr('');
    try {
      await action();
      await done();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Something went wrong.');
      setBusy(false);
    }
  };
  return { busy, err, run };
}

function AddPartner({ done, close }: { done: () => Promise<void>; close: () => void }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<PartnerCategoryId>('corporates');
  const [url, setUrl] = useState('');
  const [desc, setDesc] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const { busy, err, run } = useAction(done);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (file) void run(() => addPartner(name, category, url, desc, file));
  };

  return (
    <Modal label="Add partner">
      <h3>Add partner</h3>
      <form onSubmit={submit}>
        <label>Name<input style={field} required value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>
          Category
          <select style={field} value={category} onChange={(e) => setCategory(e.target.value as PartnerCategoryId)}>
            {PARTNER_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label[0]}</option>)}
          </select>
        </label>
        <label>Website link<input style={field} type="url" required placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} /></label>
        <label>Description<textarea style={field} rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
        <label>Logo (PNG or JPG, max 2 MB)<input style={field} type="file" accept="image/png,image/jpeg" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
        {err && <div className="adm-banner warn">{err}</div>}
        <div className="hcard-act">
          <button type="submit" className="btn btn-p btn-sm" disabled={busy}>{busy ? 'Adding...' : 'Add partner'}</button>
          <button type="button" className="btn btn-s btn-sm" disabled={busy} onClick={close}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

function PartnerEditor({ partner, done, close }: { partner: PartnerEntry; done: () => Promise<void>; close: () => void }) {
  const original = partner.role?.[0] ?? '';
  const [desc, setDesc] = useState(original);
  const [file, setFile] = useState<File | null>(null);
  const { busy, err, run } = useAction(done);

  return (
    <Modal label={`Edit ${partner.name}`}>
      <h3>{partner.name}</h3>
      <label>Change logo (PNG or JPG, max 2 MB)<input style={field} type="file" accept="image/png,image/jpeg" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></label>
      <label>Description<textarea style={field} rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
      {err && <div className="adm-banner warn">{err}</div>}
      <div className="hcard-act">
        <button type="button" className="btn btn-p btn-sm" disabled={busy || (!file && desc === original)} onClick={() => void run(() => savePartner(partner.id, desc === original ? null : desc, file))}>
          Save
        </button>
        <button type="button" className="btn btn-s btn-sm" disabled={busy} onClick={close}>Cancel</button>
      </div>
    </Modal>
  );
}

function ConfirmRemove({ partner, done, close }: { partner: PartnerEntry; done: () => Promise<void>; close: () => void }) {
  const { busy, err, run } = useAction(done);

  return (
    <Modal label={`Remove ${partner.name}`}>
      <h3>Are you sure?</h3>
      <p>Do you want to permanently delete <strong>{partner.name}</strong>? This cannot be undone.</p>
      {err && <div className="adm-banner warn">{err}</div>}
      <div className="hcard-act">
        <button type="button" className="btn btn-s btn-sm" style={{ color: '#C0262D' }} disabled={busy} onClick={() => void run(() => deletePartner(partner))}>
          {busy ? 'Deleting...' : 'Yes'}
        </button>
        <button type="button" className="btn btn-p btn-sm" disabled={busy} onClick={close}>No</button>
      </div>
    </Modal>
  );
}

export function AdminPartnersPage() {
  const { adm, refreshAdminState } = useApp();
  const { partners, error, reload } = usePartners();
  const [openId, setOpenId] = useState<string | null>(null);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  const signedUpPartners = adm.users.filter((u) => u.role === 'partner');
  const selected = partners.find((p) => p.id === openId);
  const removing = partners.find((p) => p.id === removeId);

  const close = () => {
    setOpenId(null);
    setRemoveId(null);
    setAdding(false);
  };
  const done = async () => {
    await reload();
    close();
  };

  const renderCounts = (pid: string) => {
    const mentorCount = adm.mentors.filter((m) => m.partnerId === pid && m.status === 'approved').length;
    const juryCount = (adm.juryMembers || []).filter((j) => j.partnerId === pid && j.status === 'approved').length;
    return (
      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
        <span className="pill win">Mentor {mentorCount}</span>
        <span className="pill open">Jury {juryCount}</span>
      </div>
    );
  };

  return (
    <AdminShell title="Partners">
      <p className="muted">Open a partner to edit it. Changes appear on the Our Partners page.</p>
      <button type="button" className="btn btn-p btn-sm" style={{ marginBottom: 16 }} onClick={() => setAdding(true)}>
        + Add partner
      </button>
      {error && <div className="adm-banner warn">Could not load partners from Supabase: {error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
        {partners.map((p) => {
          const matchedUser = signedUpPartners.find(
            (u) => u.id === p.id || u.name.toLowerCase() === p.name.toLowerCase()
          );
          return (
            <div key={p.id} className="adm-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 220 }}>
              <button
                type="button"
                onClick={() => setOpenId(p.id)}
                style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 12, textAlign: 'left', cursor: 'pointer', font: 'inherit', background: 'none', border: 0, padding: 0 }}
              >
                {p.logo ? (
                  <img src={p.logo} alt="" style={{ height: 80, maxWidth: '75%', objectFit: 'contain' }} />
                ) : (
                  <div style={{ height: 80, display: 'flex', alignItems: 'center', fontSize: 13 }} className="muted">
                    No logo uploaded
                  </div>
                )}
                <span>
                  <strong style={{ fontSize: 18 }}>{p.name}</strong>{' '}
                  <span className="muted">{TYPES[p.id] ?? PARTNER_CATEGORIES.find((c) => c.id === p.category)?.label[0]}</span>
                </span>
                {p.role && <span className="muted">{p.role[0]}</span>}
                {renderCounts(matchedUser?.id || p.id)}
              </button>
              <button type="button" className="btn btn-s btn-sm" style={{ alignSelf: 'flex-end', color: '#C0262D' }} onClick={() => setRemoveId(p.id)}>
                Remove
              </button>
            </div>
          );
        })}
      </div>

      {adding && <AddPartner done={done} close={close} />}
      {selected && <PartnerEditor key={selected.id} partner={selected} done={done} close={close} />}
      {removing && <ConfirmRemove key={removing.id} partner={removing} done={done} close={close} />}
    </AdminShell>
  );
}