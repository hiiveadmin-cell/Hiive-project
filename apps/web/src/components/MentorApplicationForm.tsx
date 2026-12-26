import { useEffect, useState } from 'react';
import {
  HACKS,
  MN_EXP,
  MN_HOURS,
  MN_LANGS,
  MN_MODE,
  MN_ORGT,
  MN_QUAL,
  resolvePartnerOrganizationDefaults,
  type MentorRecord,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { apiFetch, hasApiBackend } from '../lib/api';
import { submitPartnerApprovedMentor } from '../lib/partnerPortal';

interface MentorApplicationFormProps {
  hackId?: string;
  partnerId?: string;
  onSuccess?: (refCode: string) => void;
}

export function MentorApplicationForm({
  hackId = 'biodegradable-packaging',
  partnerId,
  onSuccess,
}: MentorApplicationFormProps) {
  const { user, adm, updateAdm, logAudit, refreshAdminState } = useApp();
  const hack = HACKS.find((h) => h.id === hackId) || HACKS[0];
  const partnerOrgDefaults =
    partnerId && user ? resolvePartnerOrganizationDefaults(user) : null;

  const [mStep, setMStep] = useState(1);
  const [mSal, setMSal] = useState('');
  const [mName, setMName] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mMobile, setMMobile] = useState('');
  const [mCity, setMCity] = useState('');
  const [mOrg, setMOrg] = useState(() => partnerOrgDefaults?.org || '');
  const [mOrgT, setMOrgT] = useState(() => partnerOrgDefaults?.orgt || '');
  const [mDesig, setMDesig] = useState('');
  const [mQual, setMQual] = useState('');
  const [mExp, setMExp] = useState(0);
  const [mAreas, setMAreas] = useState<string[]>([]);
  const [mBio, setMBio] = useState('');
  const [mHours, setMHours] = useState('');
  const [mMode, setMMode] = useState('');
  const [mLangs, setMLangs] = useState<string[]>([]);
  const [mDoneRef, setMDoneRef] = useState('');
  const [mError, setMError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!partnerId || !user) return;
    const defaults = resolvePartnerOrganizationDefaults(user);
    setMOrg((prev) => prev || defaults.org);
    setMOrgT(defaults.orgt);
  }, [partnerId, user?.id, user?.name, user?.partnerCategory]);

  const validateMentorStep = (step: number): string | null => {
    if (step === 1) {
      if (!mName.trim()) return 'Please enter Full Name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mEmail.trim())) return 'Please enter a valid Email address.';
      if (!/^[0-9]{10}$/.test(mMobile.trim())) return 'Please enter a valid 10-digit Mobile number.';
    }
    return null;
  };

  const goToMentorStep = (targetStep: number) => {
    setMError('');
    if (targetStep === mStep) return;
    if (targetStep < mStep) {
      setMStep(targetStep);
      return;
    }
    for (let s = mStep; s < targetStep; s += 1) {
      const err = validateMentorStep(s);
      if (err) {
        setMStep(s);
        setMError(err);
        return;
      }
    }
    setMStep(targetStep);
  };

  const submitMentor = async () => {
    setMError('');
    if (!user) return;
    for (let s = 1; s <= 3; s += 1) {
      const err = validateMentorStep(s);
      if (err) {
        setMStep(s);
        setMError(err);
        return;
      }
    }

    const idNum = adm.mentors.length + 1;
    const mRef = `HIV-MN-${2026}-${100 + idNum}`;
    const rec: MentorRecord = {
      id: `mn${Date.now()}`,
      ref: mRef,
      sal: mSal,
      name: mName.trim(),
      gender: '',
      nat: '',
      email: mEmail.trim().toLowerCase(),
      mobile: mMobile.trim(),
      state: '',
      city: mCity.trim(),
      li: '',
      idt: '',
      idf: '',
      photo: '',
      edu: mQual || mOrg.trim() ? [{ deg: mQual, sub: '', inst: mOrg.trim(), year: '' }] : [],
      certs: [],
      certFiles: [],
      assoc: 'yes',
      org: mOrg.trim(),
      orgt: mOrgT,
      desig: mDesig.trim(),
      dept: '',
      orgCity: mCity.trim(),
      orgSince: '',
      orgEmail: partnerOrgDefaults?.orgEmail || '',
      noc: '',
      free: '',
      exp: mExp,
      prevm: '',
      prevmDet: '',
      doms: [hack.dom],
      areas: mAreas,
      research: mBio.trim(),
      pubs: '',
      pat: '',
      scholar: '',
      bio: mBio.trim(),
      hacks: [hackId],
      hours: mHours,
      mode: mMode,
      langs: mLangs,
      cv: '',
      status: partnerId ? 'approved' : 'pending',
      at: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      sample: false,
      ...(partnerId
        ? {
            partnerId,
            decided: {
              by: user.id,
              at: new Date().toISOString(),
              note: 'Approved automatically via Partner Portal',
            },
          }
        : {}),
    };

    setSubmitting(true);
    try {
      if (partnerId) {
        const res = await submitPartnerApprovedMentor({
          partnerUser: user,
          form: {
            name: mName.trim(),
            email: mEmail.trim().toLowerCase(),
            mobile: mMobile.trim(),
            sal: mSal.trim(),
            org: mOrg.trim(),
            orgt: mOrgT,
            orgEmail: partnerOrgDefaults?.orgEmail || '',
            orgCity: mCity.trim(),
            desig: mDesig.trim(),
            city: mCity.trim(),
            bio: mBio.trim(),
            hacks: hackId ? [hackId] : [],
            hours: mHours,
            mode: mMode,
            langs: mLangs,
            doms: hack?.dom ? [hack.dom] : [],
            areas: mAreas,
            exp: mExp,
          },
          updateAdm,
          logAudit,
          refreshAdminState,
        });
        if (!res.ok) {
          setMError(res.error);
          return;
        }
        setMDoneRef(res.mentor.ref);
        onSuccess?.(res.mentor.ref);
        return;
      }

      if (hasApiBackend()) {
        const res = await apiFetch<{ ref: string; id: string }>('/public/mentors', {
          method: 'POST',
          body: JSON.stringify(rec),
        });
        if (!res.ok) {
          setMError(res.error);
          return;
        }
        rec.id = res.data.id;
        rec.ref = res.data.ref;
      }

      updateAdm((prev) => ({
        ...prev,
        mentors: [rec, ...prev.mentors],
      }));
      logAudit('Mentor application received', `${rec.ref} · ${mSal} ${mName}`, `${mSal} ${mName}`);
      setMDoneRef(rec.ref);
      onSuccess?.(rec.ref);
    } finally {
      setSubmitting(false);
    }
  };

  if (mDoneRef) {
    return (
      <div className="adm-banner ok">
        {partnerId ? (
          <>
            Mentor added and approved! Reference: <strong>{mDoneRef}</strong>. No admin
            verification required.
          </>
        ) : (
          <>
            Mentor application submitted! Reference: <strong>{mDoneRef}</strong>. Waiting for Admin
            approval.
          </>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="fc-head">
        <h2>{partnerId ? 'Add Partner Mentor (Auto-Approved)' : 'Apply as a HiiVE Mentor'}</h2>
      </div>
      {partnerOrgDefaults && (
        <div className="adm-banner warn" style={{ marginBottom: 14 }}>
          Organization details are pre-filled by default ({partnerOrgDefaults.org}). Mentors added by
          partners are approved automatically without admin verification.
        </div>
      )}
      <ol className="stepper">
        {['Profile', 'Organisation & expertise', 'Availability & submit'].map((lbl, idx) => (
          <li
            key={lbl}
            className={mStep === idx + 1 ? 'on' : mStep > idx + 1 ? 'done' : ''}
            onClick={() => goToMentorStep(idx + 1)}
          >
            {lbl}
          </li>
        ))}
      </ol>

      {mStep === 1 && (
        <div className="fgrid">
          <div className="fld">
            <label>Salutation</label>
            <select value={mSal} onChange={(e) => setMSal(e.target.value)}>
              <option value="">Select</option>
              <option value="Dr.">Dr.</option>
              <option value="Prof.">Prof.</option>
              <option value="Mr.">Mr.</option>
              <option value="Ms.">Ms.</option>
            </select>
          </div>
          <div className="fld">
            <label>Full Name <span className="req">*</span></label>
            <input required value={mName} onChange={(e) => setMName(e.target.value)} />
          </div>
          <div className="fld">
            <label>Email <span className="req">*</span></label>
            <input type="email" required value={mEmail} onChange={(e) => setMEmail(e.target.value)} />
          </div>
          <div className="fld">
            <label>Mobile <span className="req">*</span></label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              pattern="[0-9]{10}"
              placeholder="10-digit mobile number"
              required
              value={mMobile}
              onChange={(e) => setMMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
            />
          </div>
          <div className="fld">
            <label>City</label>
            <input value={mCity} onChange={(e) => setMCity(e.target.value)} />
          </div>
          <div className="fld">
            <label>Highest Qualification</label>
            <select value={mQual} onChange={(e) => setMQual(e.target.value)}>
              <option value="">Select qualification</option>
              {MN_QUAL.map(([k, en]) => (
                <option key={k} value={en}>{en}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {mStep === 2 && (
        <div className="fgrid">
          <div className="fld">
            <label>Organisation</label>
            <input value={mOrg} onChange={(e) => setMOrg(e.target.value)} />
          </div>
          <div className="fld">
            <label>Organisation Type</label>
            <select value={mOrgT} onChange={(e) => setMOrgT(e.target.value)}>
              <option value="">Select type</option>
              {MN_ORGT.map(([k, en]) => (
                <option key={k} value={k}>{en}</option>
              ))}
            </select>
          </div>
          <div className="fld">
            <label>Designation</label>
            <input value={mDesig} onChange={(e) => setMDesig(e.target.value)} />
          </div>
          <div className="fld">
            <label>Years Experience</label>
            <input type="number" min={0} value={mExp} onChange={(e) => setMExp(Number(e.target.value) || 0)} />
          </div>
          <div className="fld full">
            <label>Mentoring Areas</label>
            <div className="ev-chips">
              {MN_EXP.map(([k, en]) => (
                <button
                  key={k}
                  type="button"
                  className={`chip${mAreas.includes(k) ? ' on' : ''}`}
                  onClick={() => setMAreas(mAreas.includes(k) ? mAreas.filter((x) => x !== k) : [...mAreas, k])}
                >
                  {en}
                </button>
              ))}
            </div>
          </div>
          <div className="fld full">
            <label>Brief Bio</label>
            <textarea rows={3} value={mBio} onChange={(e) => setMBio(e.target.value)} />
          </div>
        </div>
      )}

      {mStep === 3 && (
        <div className="fgrid">
          <div className="fld">
            <label>Monthly Availability</label>
            <select value={mHours} onChange={(e) => setMHours(e.target.value)}>
              <option value="">Select hours</option>
              {MN_HOURS.map(([k, en]) => (
                <option key={k} value={k}>{en}</option>
              ))}
            </select>
          </div>
          <div className="fld">
            <label>Mentoring Mode</label>
            <select value={mMode} onChange={(e) => setMMode(e.target.value)}>
              <option value="">Select mode</option>
              {MN_MODE.map(([k, en]) => (
                <option key={k} value={k}>{en}</option>
              ))}
            </select>
          </div>
          <div className="fld full">
            <label>Languages</label>
            <div className="ev-chips">
              {MN_LANGS.map(([, en]) => (
                <button
                  key={en}
                  type="button"
                  className={`chip${mLangs.includes(en) ? ' on' : ''}`}
                  onClick={() => setMLangs(mLangs.includes(en) ? mLangs.filter((x) => x !== en) : [...mLangs, en])}
                >
                  {en}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {mError && (
        <div className="adm-banner err" role="alert" style={{ marginTop: 14 }}>
          {mError}
        </div>
      )}

      <div className="wnav">
        {mStep > 1 && (
          <button type="button" className="btn btn-line btn-sm" onClick={() => goToMentorStep(mStep - 1)}>
            Back
          </button>
        )}
        <span className="wsp" />
        {mStep < 3 ? (
          <button type="button" className="btn btn-navy" onClick={() => goToMentorStep(mStep + 1)}>
            Continue
          </button>
        ) : (
          <button type="button" className="btn btn-honey" disabled={submitting} onClick={() => void submitMentor()}>
            {submitting ? 'Submitting...' : 'Submit Mentor Application'}
          </button>
        )}
      </div>
    </div>
  );
}