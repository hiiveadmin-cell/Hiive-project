import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { GUIDE_KEY, PG_CRIT, PG_PASS, evaluateGuideScore } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { AnimatedBar, PageTransition } from '../../components/MotionPrimitives';

const GUIDE_SECTIONS = [
  ['1. Why Legrand & HiiVE', 'Replacing conventional single-use electrical packaging (blister packs, EPS foam, polybags) with indigenous, bio-based and biodegradable solutions made in India.'],
  ['2. Four Phases (24 Months)', 'Mobilise (Month 1) -> Innovate & Lab Trials (Months 2-12) -> Validate & Certify (Months 13-18) -> Scale & Adopt with Legrand India (Months 19-24).'],
  ['3. Five Participation Tracks', '1) Students (colleges/universities), 2) Researchers & Scientists, 3) Startups & Innovators, 4) MSMEs & Converters, 5) Open Category.'],
  ['4. Scientific & Material Targets', 'Minimum 90% bio-based carbon content (ASTM D6866 / C14), minimum 90% biodegradation (ISO 14855 / IS 17899), zero microplastics or heavy-metal residue.'],
  ['5. Team Rules & Maharashtra Scope', '2 to 4 members per team. At least the team lead or core entity must reside / operate in Maharashtra.'],
  ['6. Evaluation & Three Qualifying Gates', 'Gate A: Biodegradability Evidence >= 18/25. Gate B: Packaging Performance >= 14/20. Gate Total: >= 70/100 overall.'],
  ['7. IP & Conflict of Interest', 'Pre-existing IP stays with the team; challenge deliverables and joint licensing follow the signed MoU and COI disclosure rules.'],
  ['8. Certified Testing & Pilot Support', 'Access to CIPET/ARAI/accredited lab testing vouchers, Legrand factory converting-line trials, and assigned subject mentors.'],
];

const EXAMPLES: Array<{ name: string; vals: number[]; why: string }> = [
  { name: 'Bagasse Moulded Insert', vals: [21, 16, 12, 12, 11, 8], why: 'Passes all 3 gates cleanly (Total 80/100).' },
  { name: 'PLA-Starch Blister Film', vals: [18, 15, 11, 11, 10, 8], why: 'Just meets Gate A (18), Gate B (15), Total (73).' },
  { name: 'Unverified Oxo-Film', vals: [11, 18, 14, 10, 12, 9], why: 'Total 74 >= 70, BUT fails Gate A (11 < 18) -> Disqualified.' },
  { name: 'Fragile Raw Fibre Tray', vals: [22, 11, 11, 12, 11, 8], why: 'Total 75 >= 70, BUT fails Gate B (11 < 14) -> Disqualified.' },
];

export function ParticipantGuidePage() {
  const { lang, L } = useApp();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const fromReview = sp.get('from') === 'review';
  const registerTarget = fromReview
    ? '/hackathons/biodegradable-packaging/register?step=5'
    : '/hackathons/biodegradable-packaging/register';
  const [vals, setVals] = useState<number[]>([19, 15, 11, 11, 10, 8]);
  const [ack, setAck] = useState(() => sessionStorage.getItem('hiive-ack-biodegradable-packaging') === '1');
  const [ackErr, setAckErr] = useState('');
  const [showAllSec, setShowAllSec] = useState(true);

  const res = evaluateGuideScore(vals);

  const handleAck = (checked: boolean) => {
    setAck(checked);
    if (checked) setAckErr('');
    sessionStorage.setItem('hiive-ack-biodegradable-packaging', checked ? '1' : '0');
  };

  const handleProceed = () => {
    if (!ack) {
      setAckErr(
        L(
          'Please tick the confirmation checkbox above before proceeding to team registration.',
          'कृपया संघ नोंदणीकडे जाण्यापूर्वी वरील पुष्टी चेकबॉक्सवर टिक करा.'
        )
      );
      return;
    }
    sessionStorage.setItem('hiive-ack-biodegradable-packaging', '1');
    nav(registerTarget);
  };

  return (
    <PageTransition keyId="guide">
      <section className="page-hero pattern" style={{ ['--acc' as string]: '#1E7FD8' }}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
            <span aria-hidden="true">/</span>
            <Link to="/hackathons">{L('Hackathons', 'हॅकेथॉन')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{L('Legrand Participant Guide', 'लेग्रँड सहभागी मार्गदर्शक')}</span>
          </nav>
          <div className="ph-row">
            <div className="ph-ic"><Ic name="shield" size={32} /></div>
            <div>
              <h1>
                {L(
                  'Legrand-HiiVE Sustainable Packaging Solutions Challenge — Participant Guide',
                  'लेग्रँड-HiiVE शाश्वत पॅकेजिंग उपाय आव्हान — सहभागी मार्गदर्शक'
                )}
              </h1>
              <p className="lead">
                {L(
                  'Mandatory rules, material standards, and interactive self-score check before registering your team.',
                  'नोंदणी करण्यापूर्वी आवश्यक नियम, साहित्य मानके आणि स्व-गुण तपासणी.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="w">
          {/* Quick key bullets */}
          <div className="guide-key">
            {GUIDE_KEY.map(([en, mr]) => (
              <div key={en} className="gk-pill">
                <Ic name="check" size={15} /> {lang === 'mr' ? mr : en}
              </div>
            ))}
          </div>

          <div className="guide-grid">
            {/* Guide Sections */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2>{L('Programme Guidelines', 'कार्यक्रम मार्गदर्शक तत्त्वे')}</h2>
                <button
                  type="button"
                  className="btn btn-s btn-sm"
                  onClick={() => setShowAllSec(!showAllSec)}
                >
                  {showAllSec ? L('Collapse', 'संक्षिप्त करा') : L('Expand all', 'सर्व पहा')}
                </button>
              </div>
              {showAllSec && (
                <div className="guide-secs">
                  {GUIDE_SECTIONS.map(([t, b]) => (
                    <div key={t} className="gsec-card">
                      <h3>{t}</h3>
                      <p>{b}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Mandatory Ack Banner */}
              <div className={`ack-panel${ack ? ' ok' : ''}`}>
                <label className="ack-chk">
                  <input
                    type="checkbox"
                    checked={ack}
                    onChange={(e) => handleAck(e.target.checked)}
                  />
                  <span>
                    {L(
                      'I have read and understood the Legrand-HiiVE Participant Guide, biodegradability targets (≥90%) and qualifying gates.',
                      'मी लेग्रँड-HiiVE सहभागी मार्गदर्शक, जैवविघटनशीलता मानके (≥९०%) आणि पात्रता नियम वाचले व समजून घेतले आहेत.'
                    )}
                  </span>
                </label>
                {ackErr && (
                  <p className="err-txt" style={{ marginTop: 8, marginBottom: 0, color: '#b42318', fontSize: '0.88rem' }}>
                    {ackErr}
                  </p>
                )}
                <div className="hcard-act" style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    onClick={handleProceed}
                    className={`btn btn-p btn-sm${ack ? '' : ' muted-btn'}`}
                  >
                    {L('Proceed to Team Registration', 'संघ नोंदणीकडे जा')} <Ic name="arrow" size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive ScoreCheck Widget */}
            <aside className="scorecheck-card">
              <div className="sc-hd">
                <span className="tag">{L('SELF-SCORE CHECK', 'स्व-गुण तपासणी')}</span>
                <h3>{L('Can your idea clear all 3 jury gates?', 'तुमची कल्पना तिन्ही निकष पूर्ण करते का?')}</h3>
              </div>

              <div className="sc-examples">
                <span>{L('Load example:', 'उदाहरण पहा:')}</span>
                <div className="ev-chips">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex.name}
                      type="button"
                      className="chip"
                      onClick={() => setVals([...ex.vals])}
                      title={ex.why}
                    >
                      {ex.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sc-sliders">
                {PG_CRIT.map((c, idx) => (
                  <div key={c.k} className="sc-row">
                    <div className="sc-row-top">
                      <strong>
                        {c.k}. {c.n}
                        {c.min ? ` (min ${c.min})` : ''}
                      </strong>
                      <span>
                        {vals[idx]} / {c.max}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={c.max}
                      value={vals[idx]}
                      onChange={(e) => {
                        const next = [...vals];
                        next[idx] = Number(e.target.value);
                        setVals(next);
                      }}
                    />
                  </div>
                ))}
              </div>

              <div className={`sc-result ${res.qualifies ? 'ok' : 'bad'}`}>
                <div className="sc-total">
                  <strong>{res.total}</strong> / 100
                </div>
                <AnimatedBar
                  value={res.total}
                  max={100}
                  color={res.qualifies ? '#16794C' : '#B42318'}
                />
                <div className="sc-gates">
                  <span className={res.gateA ? 'ok' : 'bad'}>
                    Gate A (≥18): {vals[0]}/25 {res.gateA ? '✓' : '✗'}
                  </span>
                  <span className={res.gateB ? 'ok' : 'bad'}>
                    Gate B (≥14): {vals[1]}/20 {res.gateB ? '✓' : '✗'}
                  </span>
                  <span className={res.gateT ? 'ok' : 'bad'}>
                    Total (≥{PG_PASS}): {res.total} {res.gateT ? '✓' : '✗'}
                  </span>
                </div>
                <div className="sc-verdict">
                  {res.qualifies
                    ? L('Qualifies for Phase 2 shortlisting', 'टप्पा २ निवड यादीसाठी पात्र')
                    : L('Does not meet all 3 qualifying gates', 'सर्व ३ पात्रता अटी पूर्ण होत नाहीत')}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
