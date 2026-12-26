import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  HACKS,
  JURY_ST,
  MN_MODE,
  MN_ORGT,
  STATES,
  resolvePartnerOrganizationDefaults,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { Ic } from './Icons';
import {
  associateExistingJuryForPartner,
  removePartnerJuryAssociation,
  submitPartnerApprovedJury,
} from '../lib/partnerPortal';

export function PartnerJuryPanel() {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();

  const [showAddJury, setShowAddJury] = useState(false);
  const [showAssocJury, setShowAssocJury] = useState(false);

  const [jName, setJName] = useState('');
  const [jEmail, setJEmail] = useState('');
  const [jPhone, setJPhone] = useState('');
  const [jSal, setJSal] = useState('');
  const [jOrg, setJOrg] = useState('');
  const [jOrgT, setJOrgT] = useState('');
  const [jOrgEmail, setJOrgEmail] = useState('');
  const [jDesig, setJDesig] = useState('');
  const [jDept, setJDept] = useState('');
  const [jCity, setJCity] = useState('');
  const [jState, setJState] = useState('');
  const [jMode, setJMode] = useState('');
  const [jHacks, setJHacks] = useState<string[]>([]);
  const [jBio, setJBio] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [okMsg, setOkMsg] = useState('');

  const [assocEmail, setAssocEmail] = useState('');
  const [assocMsg, setAssocMsg] = useState('');

  useEffect(() => {
    if (!user) return;
    const defaults = resolvePartnerOrganizationDefaults(user);
    setJOrg(defaults.org);
    setJOrgT(defaults.orgt);
    setJOrgEmail(defaults.orgEmail);
    setJHacks(defaults.hacks);
  }, [user?.id, user?.name, user?.email, user?.partnerCategory]);

  if (!user) return null;

  const orgDefaults = resolvePartnerOrganizationDefaults(user);
  const juryList = (adm.juryMembers || []).filter((j) => j.partnerId === user.id);
  const legacyJuries = (adm.juries || []).filter(
    (j) =>
      j.partnerId === user.id &&
      !juryList.some((x) => x.id === j.id || x.email.toLowerCase() === j.email.toLowerCase())
  );
  const myJuries = [...juryList, ...legacyJuries];

  const resetForm = () => {
    setJName('');
    setJEmail('');
    setJPhone('');
    setJSal('');
    setJOrg(orgDefaults.org);
    setJOrgT(orgDefaults.orgt);
    setJOrgEmail(orgDefaults.orgEmail);
    setJDesig('');
    setJDept('');
    setJCity('');
    setJState('');
    setJMode('');
    setJHacks(orgDefaults.hacks);
    setJBio('');
  };

  const cleanSearch = assocEmail.trim().toLowerCase();
  const matchedExisting = cleanSearch
    ? (adm.juryMembers || []).find((j) => j.email.toLowerCase() === cleanSearch) ||
      adm.users.find((u) => u.role === 'jury' && u.email.toLowerCase() === cleanSearch)
    : undefined;

  const handleCreateJury = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    setOkMsg('');
    setBusy(true);
    try {
      const res = await submitPartnerApprovedJury({
        partnerUser: user,
        form: {
          name: jName,
          email: jEmail,
          mobile: jPhone,
          sal: jSal,
          org: jOrg,
          orgt: jOrgT,
          orgEmail: jOrgEmail,
          desig: jDesig,
          dept: jDept,
          city: jCity,
          state: jState,
          mode: jMode,
          hacks: jHacks,
          bio: jBio,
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
      setShowAddJury(false);
      setOkMsg(`Jury member ${res.jury.name} added.`);
    } finally {
      setBusy(false);
    }
  };

  const handleAssociateJury = async () => {
    setAssocMsg('');
    setOkMsg('');
    setBusy(true);
    try {
      const res = await associateExistingJuryForPartner({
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
      setShowAssocJury(false);
      setOkMsg('Jury member associated and approved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-section="partner-jury-panel" className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setShowAddJury((v) => !v);
            setErr('');
          }}
          className="cursor-pointer rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-4 py-2 text-xs font-bold text-navy shadow-sm"
        >
          {showAddJury ? 'Close Form' : '+ Add Jury'}
        </button>
        <button
          type="button"
          onClick={() => {
            setShowAssocJury((v) => !v);
            setAssocMsg('');
          }}
          className="cursor-pointer rounded-xl border border-line bg-card px-4 py-2 text-xs font-bold text-ink hover:bg-honey-soft"
        >
          + Add Associated Jury
        </button>
      </div>

      {okMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {okMsg}
        </div>
      )}

      {showAssocJury && (
        <section
          data-section="partner-associate-jury-box"
          className="space-y-3 rounded-2xl border border-line bg-card p-5 shadow-hiive"
        >
          <h3 className="m-0 font-heading text-base font-bold text-ink">
            Add Associated Jury
          </h3>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              placeholder="Enter jury email..."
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
              onClick={() => void handleAssociateJury()}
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
                onClick={() => void handleAssociateJury()}
                className="cursor-pointer rounded-lg border border-honey bg-honey px-3 py-1 text-xs font-bold text-navy"
              >
                Add to My Jury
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

      {showAddJury && (
        <form
          data-section="partner-add-jury-form"
          onSubmit={(e) => void handleCreateJury(e)}
          className="space-y-4 rounded-2xl border border-line bg-card p-5 shadow-hiive"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 font-heading text-lg font-bold text-ink">
              Add Jury Member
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
                value={jName}
                onChange={(e) => setJName(e.target.value)}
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
                placeholder="jury@organization.in"
                value={jEmail}
                onChange={(e) => setJEmail(e.target.value)}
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
                value={jPhone}
                onChange={(e) => setJPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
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
                  value={jOrg}
                  onChange={(e) => setJOrg(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">Organisation Type</label>
                <select
                  value={jOrgT}
                  onChange={(e) => setJOrgT(e.target.value)}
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
                  value={jOrgEmail}
                  onChange={(e) => setJOrgEmail(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">Salutation</label>
                <select
                  value={jSal}
                  onChange={(e) => setJSal(e.target.value)}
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
                  value={jDesig}
                  onChange={(e) => setJDesig(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">Department</label>
                <input
                  value={jDept}
                  onChange={(e) => setJDept(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">City</label>
                <input
                  value={jCity}
                  onChange={(e) => setJCity(e.target.value)}
                  className="w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-muted">State</label>
                <select
                  value={jState}
                  onChange={(e) => setJState(e.target.value)}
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
                <label className="mb-1 block text-xs font-bold text-muted">Evaluation Mode</label>
                <select
                  value={jMode}
                  onChange={(e) => setJMode(e.target.value)}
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
              <div className="sm:col-span-2 lg:col-span-3">
                <label className="mb-1 block text-xs font-bold text-muted">Hackathons</label>
                <div className="flex flex-wrap gap-1.5">
                  {HACKS.map((h) => {
                    const active = jHacks.includes(h.id);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() =>
                          setJHacks(
                            active ? jHacks.filter((x) => x !== h.id) : [...jHacks, h.id]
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
                  value={jBio}
                  onChange={(e) => setJBio(e.target.value)}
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
              <span>{busy ? 'Saving...' : 'Add Jury Member'}</span>
            </button>
          </div>
        </form>
      )}

      <section
        data-section="partner-jury-table"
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
              {myJuries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-sm text-muted">
                    No jury members added yet.
                  </td>
                </tr>
              ) : (
                myJuries.map((j) => {
                  const st = JURY_ST[j.status] || ['Approved', 'open'];
                  const badgeCls =
                    j.status === 'approved'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : j.status === 'rejected'
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-amber-200 bg-amber-50 text-amber-800';
                  return (
                    <tr key={j.id} className="border-b border-line last:border-b-0">
                      <td className="py-3 pr-4">
                        <Link
                          to={`/partner/jury/${j.id}`}
                          className="font-heading font-bold text-ink no-underline hover:underline"
                        >
                          {j.sal ? `${j.sal} ` : ''}
                          {j.name}
                        </Link>
                        {j.ref && <div className="font-mono text-xs text-muted">{j.ref}</div>}
                      </td>
                      <td className="py-3 pr-4 text-xs text-ink">
                        <div>{j.email}</div>
                        <div className="text-muted">{j.mobile || j.phone || '—'}</div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-ink">
                        {j.org || orgDefaults.org}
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
                            void removePartnerJuryAssociation({
                              juryId: j.id,
                              juryName: j.name,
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
