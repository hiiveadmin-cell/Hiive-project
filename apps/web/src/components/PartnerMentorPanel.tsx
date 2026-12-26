import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  HACKS,
  MN_HOURS,
  MN_MODE,
  MN_ORGT,
  MN_ST,
  STATES,
  resolvePartnerOrganizationDefaults,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { Ic } from './Icons';
import {
  associateExistingMentorForPartner,
  removePartnerMentorAssociation,
  submitPartnerApprovedMentor,
} from '../lib/partnerPortal';

export function PartnerMentorPanel() {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();

  const [showAddMentor, setShowAddMentor] = useState(false);
  const [showAssocMentor, setShowAssocMentor] = useState(false);
  const [mName, setMName] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [mSal, setMSal] = useState('');
  const [mOrg, setMOrg] = useState('');
  const [mOrgT, setMOrgT] = useState('');
  const [mOrgEmail, setMOrgEmail] = useState('');
  const [mDesig, setMDesig] = useState('');
  const [mDept, setMDept] = useState('');
  const [mCity, setMCity] = useState('');
  const [mState, setMState] = useState('');
  const [mHours, setMHours] = useState('');
  const [mMode, setMMode] = useState('');
  const [mHacks, setMHacks] = useState<string[]>([]);
  const [mBio, setMBio] = useState('');
  const [assocEmail, setAssocEmail] = useState('');
  const [assocMsg, setAssocMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [okMsg, setOkMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    const defaults = resolvePartnerOrganizationDefaults(user);
    setMOrg(defaults.org);
    setMOrgT(defaults.orgt);
    setMOrgEmail(defaults.orgEmail);
    setMHacks(defaults.hacks);
  }, [user?.id, user?.name, user?.email, user?.partnerCategory]);

  if (!user) return null;

  const orgDefaults = resolvePartnerOrganizationDefaults(user);
  const myMentors = adm.mentors.filter((m) => m.partnerId === user.id);

  const resetForm = () => {
    setMName('');
    setMEmail('');
    setMPhone('');
    setMSal('');
    setMOrg(orgDefaults.org);
    setMOrgT(orgDefaults.orgt);
    setMOrgEmail(orgDefaults.orgEmail);
    setMDesig('');
    setMDept('');
    setMCity('');
    setMState('');
    setMHours('');
    setMMode('');
    setMHacks(orgDefaults.hacks);
    setMBio('');
  };

  const cleanSearch = assocEmail.trim().toLowerCase();
  const matchedExisting = cleanSearch
    ? adm.mentors.find((m) => m.email.toLowerCase() === cleanSearch) ||
      adm.users.find((u) => u.role === 'mentor' && u.email.toLowerCase() === cleanSearch)
    : undefined;

  const handleCreateMentor = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    setOkMsg('');
    setBusy(true);
    try {
      const res = await submitPartnerApprovedMentor({
        partnerUser: user,
        form: {
          name: mName,
          email: mEmail,
          mobile: mPhone,
          sal: mSal,
          org: mOrg,
          orgt: mOrgT,
          orgEmail: mOrgEmail,
          desig: mDesig,
          dept: mDept,
          city: mCity,
          state: mState,
          hours: mHours,
          mode: mMode,
          hacks: mHacks,
          bio: mBio,
        },
        updateAdm,
        logAudit,
        refreshAdminState,
      });
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      resetForm();
      setShowAddMentor(false);
      setOkMsg(`Mentor ${res.mentor.name} added `);
    } finally {
      setBusy(false);
    }
  };

  const handleAssociateMentor = async () => {
    setAssocMsg('');
    setOkMsg('');
    setBusy(true);
    try {
      const res = await associateExistingMentorForPartner({
        partnerUser: user,
        email: assocEmail,
        adm,
        updateAdm,
        logAudit,
        refreshAdminState,
      });
      if (!res.ok) {
        setAssocMsg(res.error);
        return;
      }
      setAssocEmail('');
      setShowAssocMentor(false);
      setOkMsg('Mentor associated and approved automatically.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-section="partner-mentor-panel" className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setShowAddMentor((v) => !v);
            setErr('');
          }}
          className="cursor-pointer rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-4 py-2 text-xs font-bold text-navy shadow-sm"
        >
          {showAddMentor ? 'Close Form' : '+ Add Mentor'}
        </button>
        <button
          type="button"
          onClick={() => {
            setShowAssocMentor((v) => !v);
            setAssocMsg('');
          }}
          className="cursor-pointer rounded-xl border border-line bg-card px-4 py-2 text-xs font-bold text-ink hover:bg-honey-soft"
        >
          + Add Associated Mentor
        </button>
      </div>

      {okMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {okMsg}
        </div>
      )}

      {showAssocMentor && (
        <section
          data-section="partner-associate-mentor-box"
          className="space-y-3 rounded-2xl border border-line bg-card p-5 shadow-hiive"
        >
          <h3 className="m-0 font-heading text-base font-bold text-ink">
            Add Associated Mentor
          </h3>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              placeholder="Enter mentor email..."
              value={assocEmail}
              onChange={(e) => {
                setAssocEmail(e.target.value);
                setAssocMsg('');
              }}
              className="flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleAssociateMentor()}
              className="cursor-pointer rounded-xl border border-navy bg-navy px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              Add
            </button>
          </div>
          {matchedExisting && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900">
              <span>
                Found: <strong>{matchedExisting.name}</strong> ({matchedExisting.email})
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleAssociateMentor()}
                className="cursor-pointer rounded-lg border border-honey bg-honey px-3 py-1 text-xs font-bold text-navy"
              >
                Add to My Mentors
              </button>
            </div>
          )}
          {assocMsg && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
              {assocMsg}
            </div>
          )}
        </section>
      )}

      {showAddMentor && (
        <form
          data-section="partner-add-mentor-form"
          onSubmit={(e) => void handleCreateMentor(e)}
          className="space-y-4 rounded-2xl border border-line bg-card p-5 shadow-hiive"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 font-heading text-lg font-bold text-ink">
              Add Mentor
            </h3>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-0.5 text-[11px] font-bold text-emerald-800">
              Auto-approved · No admin verification needed
            </span>
          </div>

          <div className="rounded-xl border border-honey-3 bg-honey-soft px-3.5 py-2.5 text-xs font-semibold text-ink">
            Only Name, Email, and Phone are required. All other fields are optional, and
            organisation details are pre-filled from {orgDefaults.org}.
          </div>

          {err && (
            <div
              role="alert"
              className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              {err}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-ink">
                Full Name <span className="text-saffron">*</span>
              </label>
              <input
                required
                placeholder="Enter full name"
                value={mName}
                onChange={(e) => setMName(e.target.value)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-ink">
                Email <span className="text-saffron">*</span>
              </label>
              <input
                type="email"
                required
                placeholder="mentor@organization.in"
                value={mEmail}
                onChange={(e) => setMEmail(e.target.value)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-ink">
                Phone Number <span className="text-saffron">*</span>
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                pattern="[0-9]{10}"
                required
                placeholder="10-digit mobile number"
                value={mPhone}
                onChange={(e) => setMPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2 text-sm text-ink"
              />
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-line bg-bg/50 p-4">
            <div className="text-xs font-bold uppercase tracking-wide text-muted">
              Optional Details (Pre-filled from Partner Details)
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">Organisation Name</label>
                <input
                  value={mOrg}
                  onChange={(e) => setMOrg(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">Organisation Type</label>
                <select
                  value={mOrgT}
                  onChange={(e) => setMOrgT(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                >
                  <option value="">Select</option>
                  {MN_ORGT.map(([k, en]) => (
                    <option key={k} value={k}>
                      {en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">
                  Official Organisation Email
                </label>
                <input
                  type="email"
                  value={mOrgEmail}
                  onChange={(e) => setMOrgEmail(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">Salutation</label>
                <select
                  value={mSal}
                  onChange={(e) => setMSal(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                >
                  <option value="">Select</option>
                  {['Dr.', 'Prof.', 'Mr.', 'Ms.', 'Mx.'].map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">Designation</label>
                <input
                  value={mDesig}
                  onChange={(e) => setMDesig(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">Department</label>
                <input
                  value={mDept}
                  onChange={(e) => setMDept(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">City</label>
                <input
                  value={mCity}
                  onChange={(e) => setMCity(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">State</label>
                <select
                  value={mState}
                  onChange={(e) => setMState(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                >
                  <option value="">Select state</option>
                  {STATES.map(([en]) => (
                    <option key={en} value={en}>
                      {en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">Monthly Hours</label>
                <select
                  value={mHours}
                  onChange={(e) => setMHours(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                >
                  <option value="">Select</option>
                  {MN_HOURS.map(([k, en]) => (
                    <option key={k} value={k}>
                      {en}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">Mentoring Mode</label>
                <select
                  value={mMode}
                  onChange={(e) => setMMode(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                >
                  <option value="">Select</option>
                  {MN_MODE.map(([k, en]) => (
                    <option key={k} value={k}>
                      {en}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold text-muted">Hackathons</label>
                <div className="flex flex-wrap gap-1.5">
                  {HACKS.map((h) => {
                    const active = mHacks.includes(h.id);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() =>
                          setMHacks(
                            active ? mHacks.filter((x) => x !== h.id) : [...mHacks, h.id]
                          )
                        }
                        className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold ${
                          active
                            ? 'border-honey bg-honey text-navy'
                            : 'border-line bg-card text-ink'
                        }`}
                      >
                        {h.en.n}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="mb-1 block text-xs font-bold text-muted">Brief Bio</label>
                <textarea
                  rows={2}
                  value={mBio}
                  onChange={(e) => setMBio(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
            </div>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-navy bg-navy px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              <Ic name="check" size={14} />
              <span>{busy ? 'Saving...' : 'Add Mentor'}</span>
            </button>
          </div>
        </form>
      )}

      <section
        data-section="partner-mentor-table"
        className="rounded-2xl border border-line bg-card p-5 shadow-hiive"
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs uppercase text-muted">
                <th className="py-2.5 pr-4">Name</th>
                <th className="py-2.5 pr-4">Email &amp; Phone</th>
                <th className="py-2.5 pr-4">Organisation</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5">Action</th>
              </tr>
            </thead>
            <tbody>
              {myMentors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-sm text-muted">
                    No mentors added yet.
                  </td>
                </tr>
              ) : (
                myMentors.map((m) => {
                  const st = MN_ST[m.status] || ['Approved', 'open'];
                  const badgeCls =
                    m.status === 'approved'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : m.status === 'rejected'
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-amber-200 bg-amber-50 text-amber-800';
                  return (
                    <tr key={m.id} className="border-b border-line last:border-b-0">
                      <td className="py-3 pr-4">
                        <Link
                          to={`/partner/mentors/${m.id}`}
                          className="font-heading font-bold text-ink no-underline hover:underline"
                        >
                          {m.sal ? `${m.sal} ` : ''}
                          {m.name}
                        </Link>
                        {m.ref && <div className="font-mono text-xs text-muted">{m.ref}</div>}
                      </td>
                      <td className="py-3 pr-4 text-xs text-ink">
                        <div>{m.email}</div>
                        <div className="text-muted">{m.mobile || '—'}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-ink">
                        {m.org || orgDefaults.org}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-bold ${badgeCls}`}
                        >
                          {st[0]}
                        </span>
                      </td>
                      <td className="py-3">
                        <button
                          type="button"
                          onClick={() =>
                            void removePartnerMentorAssociation({
                              mentorId: m.id,
                              mentorName: m.name,
                              updateAdm,
                              logAudit,
                            })
                          }
                          className="cursor-pointer rounded-lg border border-line bg-bg px-3 py-1 text-xs font-bold text-[#C0262D] hover:bg-red-50"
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
      </section>
    </div>
  );
}
