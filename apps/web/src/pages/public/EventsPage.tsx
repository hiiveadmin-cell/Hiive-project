import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EVENTS } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { PageTransition, StaggerCard, StaggerGrid } from '../../components/MotionPrimitives';

function downloadIcs(title: string, date: string, times: string[] | null, where: string) {
  const dt = date.replace(/-/g, '');
  const s = times ? times[0].replace(':', '') + '00' : '100000';
  const e = times ? times[1].replace(':', '') + '00' : '120000';
  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HiiVE//Events//EN',
    'BEGIN:VEVENT',
    `UID:${dt}-${Math.random().toString(36).slice(2, 8)}@hiive.maharashtra.gov.in`,
    `DTSTART:${dt}T${s}`,
    `DTEND:${dt}T${e}`,
    `SUMMARY:${title}`,
    `LOCATION:${where}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([body], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)}.ics`;
  a.click();
}

export function EventsPage() {
  const { lang, L } = useApp();
  const [tf, setTf] = useState('all');
  const [mf, setMf] = useState('all');
  const [regEv, setRegEv] = useState<string | null>(null);
  const [rName, setRName] = useState('');
  const [rEmail, setREmail] = useState('');
  const [rDone, setRDone] = useState<string | null>(null);

  const filtered = EVENTS.filter((ev) => {
    if (tf !== 'all' && ev.type !== tf) return false;
    if (mf !== 'all' && ev.mode !== mf) return false;
    return true;
  });

  const typeLabel: Record<string, [string, string]> = {
    all: ['All events', 'सर्व उपक्रम'],
    hack: ['Hackathons', 'हॅकेथॉन'],
    work: ['Workshops', 'कार्यशाळा'],
    open: ['Open house', 'खुला दिवस'],
    meet: ['Connect', 'कनेक्ट'],
  };

  return (
    <PageTransition keyId="events">
      <section className="page-hero pattern" style={{ ['--acc' as string]: '#F2A007' }}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{L('Events', 'कार्यक्रम')}</span>
          </nav>
          <div className="ph-row">
            <div className="ph-ic"><Ic name="calendar" size={32} /></div>
            <div>
              <h1>{L('Events, Workshops & Open Houses', 'कार्यक्रम, कार्यशाळा व खुला दिवस')}</h1>
              <p className="lead">
                {L(
                  'Orientation sessions, technical masterclasses, open houses and industry-university matchmaking.',
                  'परिचय सत्रे, तांत्रिक मास्टरक्लास, खुला दिवस आणि उद्योग-विद्यापीठ जोडणी.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="w">
          <div className="ev-filters">
            <div className="ev-chips">
              {Object.entries(typeLabel).map(([k, [en, mr]]) => (
                <button
                  key={k}
                  type="button"
                  className={`chip${tf === k ? ' on' : ''}`}
                  onClick={() => setTf(k)}
                >
                  {L(en, mr)}
                </button>
              ))}
            </div>
            <div className="ev-chips">
              {[
                ['all', 'All modes', 'सर्व प्रकार'],
                ['online', 'Online', 'ऑनलाइन'],
                ['inperson', 'In person', 'प्रत्यक्ष'],
              ].map(([k, en, mr]) => (
                <button
                  key={k}
                  type="button"
                  className={`chip${mf === k ? ' on' : ''}`}
                  onClick={() => setMf(k)}
                >
                  {L(en, mr)}
                </button>
              ))}
            </div>
          </div>

          <StaggerGrid className="hgrid">
            {filtered.map((ev) => {
              const title = lang === 'mr' ? ev.n[1] : ev.n[0];
              const desc = lang === 'mr' ? ev.d[1] : ev.d[0];
              const who = lang === 'mr' ? ev.who[1] : ev.who[0];
              const where = lang === 'mr' ? ev.where[1] : ev.where[0];
              return (
                <StaggerCard key={ev.id} className="hcard">
                  <div className="hcard-top">
                    <span className={`pill ${ev.mode === 'online' ? 'open' : 'soon'}`}>
                      {ev.mode === 'online' ? L('Online', 'ऑनलाइन') : L('In person', 'प्रत्यक्ष')}
                    </span>
                    <span className="hcard-dom">
                      {ev.date || ev.month} {ev.t ? `· ${ev.t[0]}–${ev.t[1]}` : ''}
                    </span>
                  </div>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                  <div className="hcard-meta">
                    <span>
                      <Ic name="users" size={14} /> {who}
                    </span>
                    <span>
                      <Ic name="pin" size={14} /> {where}
                    </span>
                  </div>
                  <div className="hcard-act">
                    {ev.cta && (
                      <Link to={String(ev.cta[0])} className="btn btn-p btn-sm">
                        {lang === 'mr' ? ev.cta[1][1] : ev.cta[1][0]} <Ic name="arrow" size={14} />
                      </Link>
                    )}
                    <button
                      type="button"
                      className="btn btn-s btn-sm"
                      onClick={() => {
                        setRegEv(title);
                        setRDone(null);
                      }}
                    >
                      {L('Register interest', 'स्वारस्य नोंदवा')}
                    </button>
                    {ev.date && (
                      <button
                        type="button"
                        className="btn btn-s btn-sm"
                        onClick={() => downloadIcs(title, ev.date!, ev.t, where)}
                      >
                        <Ic name="calendar" size={14} /> .ics
                      </button>
                    )}
                  </div>
                </StaggerCard>
              );
            })}
          </StaggerGrid>
        </div>
      </section>

      {regEv && (
        <div className="modal-bg" role="dialog" aria-modal="true">
          <div className="modal-card">
            <h3>{L('Register Event Interest', 'कार्यक्रमासाठी नोंदणी')}</h3>
            <p className="muted">{regEv}</p>
            {rDone ? (
              <div className="ack-box">
                <Ic name="check" size={20} />
                <div>
                  <strong>{L('Registration recorded', 'नोंदणी झाली')}</strong>
                  <p>
                    {L('Reference:', 'संदर्भ:')} <code>{rDone}</code>
                  </p>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setRDone(`HIV-EV-${Math.floor(1000 + Math.random() * 9000)}`);
                }}
              >
                <div className="f-fld">
                  <label>{L('Full name', 'पूर्ण नाव')} *</label>
                  <input required value={rName} onChange={(e) => setRName(e.target.value)} />
                </div>
                <div className="f-fld">
                  <label>{L('Email address', 'ईमेल पत्ता')} *</label>
                  <input type="email" required value={rEmail} onChange={(e) => setREmail(e.target.value)} />
                </div>
                <div className="hcard-act">
                  <button type="submit" className="btn btn-p btn-sm">
                    {L('Confirm RSVP', 'नोंदणी निश्चित करा')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-s btn-sm"
                    onClick={() => setRegEv(null)}
                  >
                    {L('Cancel', 'रद्द करा')}
                  </button>
                </div>
              </form>
            )}
            {rDone && (
              <button
                type="button"
                className="btn btn-s btn-sm"
                style={{ marginTop: 12 }}
                onClick={() => setRegEv(null)}
              >
                {L('Close', 'बंद करा')}
              </button>
            )}
          </div>
        </div>
      )}
    </PageTransition>
  );
}
