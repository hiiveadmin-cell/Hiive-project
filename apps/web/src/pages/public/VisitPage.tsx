import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DIST } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';

const SLOTS = [
  ['10:00', '10:00 – 11:30 AM', 14],
  ['12:00', '12:00 – 1:30 PM', 9],
  ['14:30', '2:30 – 4:00 PM', 18],
  ['16:30', '4:30 – 6:00 PM', 6],
] as const;

export function VisitPage() {
  const { lang, L } = useApp();
  const [step, setStep] = useState(1);
  const [purpose, setPurpose] = useState('Explore labs & prototyping space');
  const [date, setDate] = useState(() => {
    const d = new Date(Date.now() + 86400000 * 3);
    return d.toISOString().slice(0, 10);
  });
  const [slot, setSlot] = useState<string>(SLOTS[0][0]);
  const [visitors, setVisitors] = useState(2);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [org, setOrg] = useState('');
  const [dist, setDist] = useState('Pune');
  const [refCode, setRefCode] = useState('');

  const upcomingDates = useMemo(() => {
    const arr: string[] = [];
    const base = new Date();
    for (let i = 1; i <= 14 && arr.length < 6; i++) {
      const d = new Date(base.getTime() + i * 86400000);
      if (d.getDay() !== 0) arr.push(d.toISOString().slice(0, 10));
    }
    return arr;
  }, []);

  const fillDemo = () => {
    setPurpose('Explore labs & prototyping space');
    setDate(upcomingDates[1] || upcomingDates[0]);
    setSlot('10:00');
    setVisitors(3);
    setName('Aarav Deshmukh');
    setEmail('aarav.deshmukh@example.edu.in');
    setMobile('9822011223');
    setOrg('COEP Technological University');
    setDist('Pune');
  };

  if (refCode) {
    return (
      <PageTransition keyId="visit-pass">
        <section className="sub-hero">
          <div className="w">
            <h1>{L('Visit Pass Confirmed', 'केंद्र भेट पास निश्चित')}</h1>
          </div>
        </section>
        <section className="sec">
          <div className="w" style={{ maxWidth: 660 }}>
            <div className="pass-card">
              <div className="pass-top">
                <div>
                  <span className="tag">{L('HiiVE CENTER E-PASS', 'HiiVE केंद्र ई-पास')}</span>
                  <h2>{refCode}</h2>
                </div>
                <svg width="72" height="72" viewBox="0 0 72 72" aria-label="QR Code">
                  <rect width="72" height="72" rx="6" fill="#0A1A33" />
                  <rect x="8" y="8" width="20" height="20" fill="#F2A007" />
                  <rect x="44" y="8" width="20" height="20" fill="#FFFFFF" />
                  <rect x="8" y="44" width="20" height="20" fill="#FFFFFF" />
                  <rect x="34" y="34" width="12" height="12" fill="#F2A007" />
                  <rect x="52" y="44" width="12" height="20" fill="#FFFFFF" />
                </svg>
              </div>
              <dl className="pass-dl">
                <dt>{L('Visitor', 'भेट देणारे')}</dt>
                <dd>{name} ({visitors} {L('visitors', 'जण')})</dd>
                <dt>{L('Organisation', 'संस्था')}</dt>
                <dd>{org || '—'} · {dist}</dd>
                <dt>{L('Date & slot', 'तारीख व वेळ')}</dt>
                <dd>{date} · {SLOTS.find((s) => s[0] === slot)?.[1]}</dd>
                <dt>{L('Purpose', 'उद्देश')}</dt>
                <dd>{purpose}</dd>
              </dl>
              <div className="hcard-act">
                <button type="button" className="btn btn-p btn-sm" onClick={() => window.print()}>
                  {L('Print E-Pass', 'ई-पास प्रिंट करा')}
                </button>
                <button
                  type="button"
                  className="btn btn-s btn-sm"
                  onClick={() => {
                    setRefCode('');
                    setStep(1);
                  }}
                >
                  {L('Book another visit', 'दुसरी भेट बुक करा')}
                </button>
              </div>
            </div>
          </div>
        </section>
      </PageTransition>
    );
  }

  return (
    <PageTransition keyId="visit">
      <section className="page-hero pattern" style={{ ['--acc' as string]: '#F2A007' }}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{L('Book a Visit', 'भेट बुक करा')}</span>
          </nav>
          <div className="sub-hero-row">
            <div className="ph-row">
              <div className="ph-ic"><Ic name="calendar" size={32} /></div>
              <div>
                <h1>{L('Book a HiiVE Center Visit', 'HiiVE केंद्र भेट बुक करा')}</h1>
                <p className="lead">
                  {L(
                    'Choose a date, pick an available slot and receive an instant E-Pass.',
                    'तारीख व उपलब्ध वेळ निवडा आणि त्वरित ई-पास मिळवा.'
                  )}
                </p>
              </div>
            </div>
            <button type="button" className="btn btn-honey btn-sm" onClick={fillDemo}>
              {L('Fill Example Data', 'उदाहरण माहिती भरा')}
            </button>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="w" style={{ maxWidth: 740 }}>
          <div className="wiz-steps">
            {[1, 2, 3].map((n) => (
              <div key={n} className={`ws-item${step === n ? ' act' : step > n ? ' done' : ''}`}>
                <span>{n}</span>
                {n === 1 ? L('Date & Slot', 'तारीख व वेळ') : n === 2 ? L('Visitor Details', 'माहिती') : L('Confirm', 'निश्चिती')}
              </div>
            ))}
          </div>

          <div className="wiz-card">
            {step === 1 && (
              <div>
                <h3>{L('Step 1 · Choose date and slot', 'टप्पा १ · तारीख व वेळ निवडा')}</h3>
                <div className="f-fld">
                  <label>{L('Visit purpose', 'भेटीचा उद्देश')}</label>
                  <select value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                    <option>Explore labs & prototyping space</option>
                    <option>Discuss hackathon participation</option>
                    <option>University / faculty delegation</option>
                    <option>Industry / CSR partnership visit</option>
                  </select>
                </div>
                <div className="f-fld">
                  <label>{L('Select date', 'तारीख निवडा')}</label>
                  <div className="ev-chips">
                    {upcomingDates.map((d) => (
                      <button
                        key={d}
                        type="button"
                        className={`chip${date === d ? ' on' : ''}`}
                        onClick={() => setDate(d)}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="f-fld">
                  <label>{L('Time slot', 'वेळ निवडा')}</label>
                  <div className="slot-grid">
                    {SLOTS.map(([id, lbl, left]) => (
                      <button
                        key={id}
                        type="button"
                        className={`slot-btn${slot === id ? ' on' : ''}`}
                        onClick={() => setSlot(id)}
                      >
                        <strong>{lbl}</strong>
                        <span>{left} {L('seats left', 'जागा शिल्लक')}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="f-act">
                  <button type="button" className="btn btn-p" onClick={() => setStep(2)}>
                    {L('Next · Visitor Details', 'पुढे · माहिती')} <Ic name="arrow" size={15} />
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h3>{L('Step 2 · Visitor details', 'टप्पा २ · भेट देणाऱ्याची माहिती')}</h3>
                <div className="f-grid">
                  <div className="f-fld">
                    <label>{L('Lead visitor name', 'मुख्य नाव')} *</label>
                    <input value={name} onChange={(e) => setName(e.target.value)} />
                  </div>
                  <div className="f-fld">
                    <label>{L('Number of visitors', 'संख्या')}</label>
                    <input
                      type="number"
                      min={1}
                      max={15}
                      value={visitors}
                      onChange={(e) => setVisitors(Number(e.target.value) || 1)}
                    />
                  </div>
                  <div className="f-fld">
                    <label>{L('Email', 'ईमेल')} *</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                  </div>
                  <div className="f-fld">
                    <label>{L('Mobile (10 digits)', 'मोबाईल')} *</label>
                    <input value={mobile} onChange={(e) => setMobile(e.target.value)} />
                  </div>
                  <div className="f-fld">
                    <label>{L('Organisation / College', 'संस्था / महाविद्यालय')}</label>
                    <input value={org} onChange={(e) => setOrg(e.target.value)} />
                  </div>
                  <div className="f-fld">
                    <label>{L('District', 'जिल्हा')}</label>
                    <select value={dist} onChange={(e) => setDist(e.target.value)}>
                      {DIST.map(([en, mr]) => (
                        <option key={en} value={en}>
                          {lang === 'mr' ? `${en} (${mr})` : en}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="f-act">
                  <button type="button" className="btn btn-s" onClick={() => setStep(1)}>
                    {L('Back', 'मागे')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-p"
                    disabled={!name.trim() || !email.trim()}
                    onClick={() => setStep(3)}
                  >
                    {L('Review Booking', 'तपासणी करा')} <Ic name="arrow" size={15} />
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h3>{L('Step 3 · Review and generate E-Pass', 'टप्पा ३ · तपासणी व ई-पास')}</h3>
                <dl className="pass-dl">
                  <dt>{L('Date & Slot', 'तारीख व वेळ')}</dt>
                  <dd>{date} · {SLOTS.find((s) => s[0] === slot)?.[1]}</dd>
                  <dt>{L('Purpose', 'उद्देश')}</dt>
                  <dd>{purpose}</dd>
                  <dt>{L('Visitor', 'भेट देणारे')}</dt>
                  <dd>{name} ({visitors}) · {email} · {mobile}</dd>
                  <dt>{L('Organisation', 'संस्था')}</dt>
                  <dd>{org || '—'} · {dist}</dd>
                </dl>
                <div className="f-act">
                  <button type="button" className="btn btn-s" onClick={() => setStep(2)}>
                    {L('Back', 'मागे')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-p"
                    onClick={() => setRefCode(`HIV-VS-${Math.floor(10000 + Math.random() * 89999)}`)}
                  >
                    {L('Confirm & Generate E-Pass', 'ई-पास तयार करा')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
