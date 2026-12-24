import { useState } from 'react';
import {
  HACKS,
  MN_EXP,
  MN_HOURS,
  MN_LANGS,
  MN_MODE,
  MN_ORGT,
  MN_QUAL,
  type MentorRecord,
} from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { apiFetch, hasApiBackend } from '../lib/api';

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
  const { user, adm, updateAdm, logAudit } = useApp();
  const hack = HACKS.find((h) => h.id === hackId) || HACKS[0];

  const [mStep, setMStep] = useState(1);
  const [mSal, setMSal] = useState('Dr.');
  const [mName, setMName] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mMobile, setMMobile] = useState('');
  const [mCity, setMCity] = useState('Pune');
  const [mOrg, setMOrg] = useState('');
  const [mOrgT, setMOrgT] = useState('academic');
  const [mDesig, setMDesig] = useState('');
  const [mQual, setMQual] = useState('PhD');
  const [mExp, setMExp] = useState(10);
  const [mAreas, setMAreas] = useState<string[]>(['materials', 'sustainability']);
  const [mBio, setMBio] = useState('');
  const [mHours, setMHours] = useState('5-8');
  const [mMode, setMMode] = useState('both');
  const [mLangs, setMLangs] = useState<string[]>(['English', 'Marathi']);
  const [mDoneRef, setMDoneRef] = useState('');
  const [mError, setMError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const validateMentorStep = (step: number): string | null => {
    if (step === 1) {
      if (!mName.trim()) return 'Please enter Full Name.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mEmail.trim())) return 'Please enter a valid Email address.';
      if (!/^[0-9]{10}$/.test(mMobile.trim())) return 'Please enter a valid 10-digit Mobile number.';
      if (!mCity.trim()) return 'Please enter City.';
      if (!mQual.trim()) return 'Please select Highest Qualification.';
    } else if (step === 2) {
      if (!mOrg.trim()) return 'Please enter Organisation.';
      if (!mOrgT.trim()) return 'Please select Organisation Type.';
      if (!mDesig.trim()) return 'Please enter Designation.';
      if (!mExp || mExp < 1) return 'Please enter Years Experience (at least 1).';
      if (!mAreas.length) return 'Please select at least one Mentoring Area.';
      if (!mBio.trim()) return 'Please enter a Brief Bio.';
    } else if (step === 3) {
      if (!mHours.trim()) return 'Please select Monthly Availability.';
      if (!mMode.trim()) return 'Please select Mentoring Mode.';
      if (!mLangs.length) return 'Please select at least one Language.';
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
      gender: 'Prefer not to say',
      nat: 'Indian',
      email: mEmail.trim().toLowerCase(),
      mobile: mMobile.trim(),
      state: 'Maharashtra',
      city: mCity.trim(),
      li: '',
      idt: 'aadhaar',
      idf: 'mentor_id.pdf',
      photo: '',
      edu: [{ deg: mQual, sub: 'Engineering / Science', inst: mOrg || 'University', year: '2014' }],
      certs: [],
      certFiles: [],
      assoc: 'yes',
      org: mOrg.trim(),
      orgt: mOrgT,
      desig: mDesig.trim(),
      dept: '',
      orgCity: mCity.trim(),
      orgSince: '2019',
      orgEmail: mEmail.trim().toLowerCase(),
      noc: 'noc.pdf',
      free: '',
      exp: mExp,
      prevm: 'Yes',
      prevmDet: 'DST / BIRAC / university incubator mentoring',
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
      cv: 'mentor_cv.pdf',
      status: 'pending',
      at: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      sample: false,
      ...(partnerId ? { partnerId } : {}),
    };

    setSubmitting(true);
    try {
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
        Mentor application submitted! Reference: <strong>{mDoneRef}</strong>. Waiting for Admin approval.
      </div>
    );
  }

  return (
    <div>
      <div className="fc-head">
        <h2>Apply as a HiiVE Mentor</h2>
      </div>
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
            <label>Salutation <span className="req">*</span></label>
            <select required value={mSal} onChange={(e) => setMSal(e.target.value)}>
              <option>Dr.</option>
              <option>Prof.</option>
              <option>Mr.</option>
              <option>Ms.</option>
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
            <label>City <span className="req">*</span></label>
            <input required value={mCity} onChange={(e) => setMCity(e.target.value)} />
          </div>
          <div className="fld">
            <label>Highest Qualification <span className="req">*</span></label>
            <select required value={mQual} onChange={(e) => setMQual(e.target.value)}>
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
            <label>Organisation <span className="req">*</span></label>
            <input required value={mOrg} onChange={(e) => setMOrg(e.target.value)} />
          </div>
          <div className="fld">
            <label>Organisation Type <span className="req">*</span></label>
            <select required value={mOrgT} onChange={(e) => setMOrgT(e.target.value)}>
              {MN_ORGT.map(([k, en]) => (
                <option key={k} value={k}>{en}</option>
              ))}
            </select>
          </div>
          <div className="fld">
            <label>Designation <span className="req">*</span></label>
            <input required value={mDesig} onChange={(e) => setMDesig(e.target.value)} />
          </div>
          <div className="fld">
            <label>Years Experience <span className="req">*</span></label>
            <input type="number" min={1} required value={mExp} onChange={(e) => setMExp(Number(e.target.value) || 0)} />
          </div>
          <div className="fld full">
            <label>Mentoring Areas <span className="req">*</span></label>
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
            <label>Brief Bio <span className="req">*</span></label>
            <textarea required rows={3} value={mBio} onChange={(e) => setMBio(e.target.value)} />
          </div>
        </div>
      )}

      {mStep === 3 && (
        <div className="fgrid">
          <div className="fld">
            <label>Monthly Availability <span className="req">*</span></label>
            <select required value={mHours} onChange={(e) => setMHours(e.target.value)}>
              {MN_HOURS.map(([k, en]) => (
                <option key={k} value={k}>{en}</option>
              ))}
            </select>
          </div>
          <div className="fld">
            <label>Mentoring Mode <span className="req">*</span></label>
            <select required value={mMode} onChange={(e) => setMMode(e.target.value)}>
              {MN_MODE.map(([k, en]) => (
                <option key={k} value={k}>{en}</option>
              ))}
            </select>
          </div>
          <div className="fld full">
            <label>Languages <span className="req">*</span></label>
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