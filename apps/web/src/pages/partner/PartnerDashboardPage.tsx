import { useEffect, useState, type FormEvent } from 'react';
import { MN_ST, type JuryMemberRecord, type PartnerSignupCategory } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from '../admin/AdminShell';
import { MentorApplicationForm } from '../../components/MentorApplicationForm';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend } from '../../lib/api';

type PartnerTab = 'overview' | 'mentors' | 'jury';
const PARTNER_CATEGORIES: PartnerSignupCategory[] = ['Universities', 'Industry', 'Community', 'Government'];

export function PartnerDashboardPage({ defaultTab = 'overview' }: { defaultTab?: PartnerTab }) {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  // Mentors state
  const [showAddMentor, setShowAddMentor] = useState(false);
  const [showAssocMentor, setShowAssocMentor] = useState(false);
  const [assocMentorEmail, setAssocMentorEmail] = useState('');
  const [assocMentorMsg, setAssocMentorMsg] = useState('');

  // Jury state
  const [showAddJury, setShowAddJury] = useState(false);
  const [jName, setJName] = useState('');
  const [jEmail, setJEmail] = useState('');
  const [jPhone, setJPhone] = useState('');
  const [jCat, setJCat] = useState<PartnerSignupCategory>('Universities');

  const [showAssocJury, setShowAssocJury] = useState(false);
  const [assocJuryEmail, setAssocJuryEmail] = useState('');
  const [assocJuryMsg, setAssocJuryMsg] = useState('');

  if (!user) return null;

  const myMentors = adm.mentors.filter((m) => m.partnerId === user.id);
  const myJuries = (adm.juries || []).filter((j) => j.partnerId === user.id);

  // Remove Mentor from Partner
  const removePartnerMentor = (id: string, name: string) => {
    if (hasApiBackend()) {
      void apiFetch(`/admin/mentors/${id}/associate`, { method: 'DELETE' });
    }
    updateAdm((prev) => ({
      ...prev,
      mentors: prev.mentors.map((m) => (m.id === id ? { ...m, partnerId: undefined } : m)),
    }));
    logAudit('Partner removed mentor', `${name}`);
  };

  // Search & Associate Mentor by Email
  const foundMentor = assocMentorEmail.trim()
    ? adm.mentors.find((m) => m.email.toLowerCase() === assocMentorEmail.trim().toLowerCase())
    : undefined;

  const associateMentor = async () => {
    const cleanEmail = assocMentorEmail.trim().toLowerCase();
    if (!cleanEmail) return;

    if (hasApiBackend()) {
      const res = await apiFetch('/admin/mentors/associate', {
        method: 'POST',
        body: JSON.stringify({ email: cleanEmail }),
      });
      if (!res.ok) {
        setAssocMentorMsg(res.error);
        return;
      }
      await refreshAdminState();
    } else if (!foundMentor) {
      setAssocMentorMsg('No mentor found with this email.');
      return;
    } else {
      updateAdm((prev) => ({
        ...prev,
        mentors: prev.mentors.map((m) => (m.id === foundMentor.id ? { ...m, partnerId: user.id } : m)),
      }));
    }

    logAudit('Partner associated mentor', cleanEmail);
    setAssocMentorEmail('');
    setAssocMentorMsg('');
    setShowAssocMentor(false);
  };

  // Add New Jury (Frontend only)
  const addJury = (e: FormEvent) => {
    e.preventDefault();
    const rec: JuryMemberRecord = {
      id: `jr${Date.now()}`,
      name: jName.trim(),
      email: jEmail.trim().toLowerCase(),
      phone: jPhone.trim(),
      category: jCat,
      partnerId: user.id,
      createdAt: new Date().toISOString(),
    };
    updateAdm((prev) => ({
      ...prev,
      juries: [rec, ...(prev.juries || [])],
    }));
    logAudit('Partner added jury', `${rec.name} (${rec.email})`);
    setJName('');
    setJEmail('');
    setJPhone('');
    setShowAddJury(false);
  };

  // Search & Associate Jury by Email (Frontend only)
  const cleanJuryEmail = assocJuryEmail.trim().toLowerCase();
  const foundJury =
    cleanJuryEmail
      ? (adm.juries || []).find((j) => j.email.toLowerCase() === cleanJuryEmail) ||
        (() => {
          const u = adm.users.find((x) => x.role === 'jury' && x.email.toLowerCase() === cleanJuryEmail);
          if (!u) return undefined;
          return {
            id: `jr_${u.id}`,
            name: u.name,
            email: u.email,
            phone: '-',
            category: user.partnerCategory || 'Industry',
            partnerId: undefined,
            createdAt: new Date().toISOString(),
          } as JuryMemberRecord;
        })()
      : undefined;

  const associateJury = () => {
    if (!foundJury) {
      setAssocJuryMsg('No jury found with this email.');
      return;
    }
    const nextRec: JuryMemberRecord = { ...foundJury, partnerId: user.id };
    updateAdm((prev) => {
      const existing = prev.juries || [];
      const exists = existing.some((j) => j.id === nextRec.id || j.email.toLowerCase() === nextRec.email.toLowerCase());
      return {
        ...prev,
        juries: exists
          ? existing.map((j) =>
              j.id === nextRec.id || j.email.toLowerCase() === nextRec.email.toLowerCase() ? nextRec : j
            )
          : [nextRec, ...existing],
      };
    });
    logAudit('Partner associated jury', `${nextRec.name} (${nextRec.email})`);
    setAssocJuryEmail('');
    setAssocJuryMsg('');
    setShowAssocJury(false);
  };

  // Remove Jury from Partner (Frontend only)
  const removeJury = (id: string, name: string) => {
    updateAdm((prev) => ({
      ...prev,
      juries: (prev.juries || []).filter((j) => j.id !== id),
    }));
    logAudit('Partner removed jury', name);
  };

  const pageTitle = defaultTab === 'mentors' ? 'Partner · Mentors' : defaultTab === 'jury' ? 'Partner · Jury' : 'Partner Dashboard';

  return (
    <AdminShell title={pageTitle}>
      <PageTransition keyId={`partner-${defaultTab}`}>
        {defaultTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            <div className="adm-panel">
              <div className="muted">Partner Category</div>
              <strong style={{ fontSize: 22 }}>{user.partnerCategory || 'Partner'}</strong>
            </div>
            <div className="adm-panel">
              <div className="muted">Approved Mentors</div>
              <strong style={{ fontSize: 22 }}>{myMentors.filter((m) => m.status === 'approved').length}</strong>
              <div className="muted" style={{ fontSize: 12 }}>
                {myMentors.filter((m) => m.status === 'pending').length} pending admin approval
              </div>
            </div>
            <div className="adm-panel">
              <div className="muted">Jury Members</div>
              <strong style={{ fontSize: 22 }}>{myJuries.length}</strong>
            </div>
          </div>
        )}

        {defaultTab === 'mentors' && (
          <div>
            <div className="hcard-act" style={{ marginBottom: 16 }}>
              <button type="button" className="btn btn-p btn-sm" onClick={() => setShowAddMentor((v) => !v)}>
                {showAddMentor ? 'Close Form' : '+ Add Member'}
              </button>
              <button type="button" className="btn btn-s btn-sm" onClick={() => setShowAssocMentor((v) => !v)}>
                + Add Associated Mentor
              </button>
            </div>

            {showAssocMentor && (
              <div className="adm-panel" style={{ marginBottom: 16 }}>
                <h3>Add Associated Mentor</h3>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <input
                    type="email"
                    placeholder="Enter mentor email..."
                    value={assocMentorEmail}
                    onChange={(e) => {
                      setAssocMentorEmail(e.target.value);
                      setAssocMentorMsg('');
                    }}
                  />
                  <button type="button" className="btn btn-p btn-sm" onClick={() => void associateMentor()}>
                    Add
                  </button>
                </div>
                {foundMentor && (
                  <div className="adm-banner ok" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>
                      Found: <strong>{foundMentor.sal} {foundMentor.name}</strong> ({foundMentor.email}) · {foundMentor.status}
                    </span>
                    <button type="button" className="btn btn-p btn-sm" onClick={() => void associateMentor()}>
                      Add to My Mentors
                    </button>
                  </div>
                )}
                {assocMentorMsg && <div className="adm-banner warn">{assocMentorMsg}</div>}
              </div>
            )}

            {showAddMentor && (
              <div className="adm-panel" style={{ marginBottom: 16 }}>
                <MentorApplicationForm
                  partnerId={user.id}
                  onSuccess={() => setShowAddMentor(false)}
                />
              </div>
            )}

            <div className="adm-panel">
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email & Mobile</th>
                      <th>Organisation</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myMentors.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="muted">No mentors added yet.</td>
                      </tr>
                    ) : (
                      myMentors.map((m) => {
                        const st = MN_ST[m.status];
                        return (
                          <tr key={m.id}>
                            <td><strong>{m.sal} {m.name}</strong></td>
                            <td>
                              {m.email}
                              <div className="muted" style={{ fontSize: 12 }}>{m.mobile}</div>
                            </td>
                            <td>{m.org}</td>
                            <td><span className={`pill ${st[1]}`}>{st[0]}</span></td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-s btn-sm"
                                style={{ color: '#C0262D' }}
                                onClick={() => removePartnerMentor(m.id, m.name)}
                              >
                                Remove
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {defaultTab === 'jury' && (
          <div>
            <div className="hcard-act" style={{ marginBottom: 16 }}>
              <button type="button" className="btn btn-p btn-sm" onClick={() => setShowAddJury((v) => !v)}>
                {showAddJury ? 'Close Form' : '+ Add Jury'}
              </button>
              <button type="button" className="btn btn-s btn-sm" onClick={() => setShowAssocJury((v) => !v)}>
                + Add Associated Jury
              </button>
            </div>

            {showAssocJury && (
              <div className="adm-panel" style={{ marginBottom: 16 }}>
                <h3>Add Associated Jury</h3>
                <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                  <input
                    type="email"
                    placeholder="Enter jury email..."
                    value={assocJuryEmail}
                    onChange={(e) => {
                      setAssocJuryEmail(e.target.value);
                      setAssocJuryMsg('');
                    }}
                  />
                </div>
                {foundJury && (
                  <div className="adm-banner ok" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>
                      Found: <strong>{foundJury.name}</strong> ({foundJury.email})
                    </span>
                    <button type="button" className="btn btn-p btn-sm" onClick={associateJury}>
                      Add to My Jury
                    </button>
                  </div>
                )}
                {assocJuryMsg && <div className="adm-banner warn">{assocJuryMsg}</div>}
              </div>
            )}

            {showAddJury && (
              <form className="adm-panel" style={{ marginBottom: 16 }} onSubmit={addJury}>
                <h3>Add Jury Member</h3>
                <div className="fgrid">
                  <div className="fld">
                    <label>Name <span className="req">*</span></label>
                    <input required value={jName} onChange={(e) => setJName(e.target.value)} />
                  </div>
                  <div className="fld">
                    <label>Email <span className="req">*</span></label>
                    <input type="email" required value={jEmail} onChange={(e) => setJEmail(e.target.value)} />
                  </div>
                  <div className="fld">
                    <label>Phone Number <span className="req">*</span></label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      pattern="[0-9]{10}"
                      required
                      value={jPhone}
                      onChange={(e) => setJPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    />
                  </div>
                  <div className="fld">
                    <label>Category <span className="req">*</span></label>
                    <select value={jCat} onChange={(e) => setJCat(e.target.value as PartnerSignupCategory)}>
                      {PARTNER_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="hcard-act" style={{ marginTop: 12 }}>
                  <button type="submit" className="btn btn-p btn-sm">Save Jury</button>
                </div>
              </form>
            )}

            <div className="adm-panel">
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Phone Number</th>
                      <th>Email</th>
                      <th>Category</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {myJuries.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="muted">No jury members added yet.</td>
                      </tr>
                    ) : (
                      myJuries.map((j) => (
                        <tr key={j.id}>
                          <td><strong>{j.name}</strong></td>
                          <td>{j.phone}</td>
                          <td>{j.email}</td>
                          <td><span className="pill open">{j.category}</span></td>
                          <td>
                            <button
                              type="button"
                              className="btn btn-s btn-sm"
                              style={{ color: '#C0262D' }}
                              onClick={() => removeJury(j.id, j.name)}
                            >
                              Remove
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </PageTransition>
    </AdminShell>
  );
}