import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';

export function GrievancePage() {
  const { L } = useApp();
  const [tab, setTab] = useState<'submit' | 'track'>('submit');
  const [cat, setCat] = useState('Hackathon registration');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [desc, setDesc] = useState('');
  const [ticket, setTicket] = useState('');
  const [trackId, setTrackId] = useState('');
  const [tracked, setTracked] = useState<string | null>(null);

  return (
    <PageTransition keyId="grievance">
      <section className="page-hero pattern" style={{ ['--acc' as string]: '#F2A007' }}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{L('Grievance & Feedback', 'तक्रार व अभिप्राय')}</span>
          </nav>
          <div className="ph-row">
            <div className="ph-ic"><Ic name="msg" size={32} /></div>
            <div>
              <h1>{L('Grievance Redressal & Feedback', 'तक्रार निवारण व अभिप्राय')}</h1>
              <p className="lead">
                {L(
                  'Submit a grievance, query or suggestion and track resolution using your ticket reference.',
                  'तुमची तक्रार, प्रश्न किंवा सूचना नोंदवा आणि तिकीट क्रमांकाद्वारे स्थिती तपासा.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="w" style={{ maxWidth: 740 }}>
          <div className="adm-tabs" style={{ marginBottom: 20 }}>
            <button
              type="button"
              className={tab === 'submit' ? 'on' : ''}
              onClick={() => setTab('submit')}
            >
              {L('Submit Grievance', 'तक्रार नोंदवा')}
            </button>
            <button
              type="button"
              className={tab === 'track' ? 'on' : ''}
              onClick={() => setTab('track')}
            >
              {L('Track Ticket Status', 'तिकीट स्थिती पहा')}
            </button>
          </div>

          {tab === 'submit' ? (
            <div className="wiz-card">
              {ticket ? (
                <div className="ack-box">
                  <Ic name="check" size={22} />
                  <div>
                    <strong>{L('Ticket Submitted Successfully', 'तिकीट यशस्वीरीत्या नोंदवले')}</strong>
                    <p>
                      {L('Your ticket number:', 'तुमचा तिकीट क्रमांक:')} <code>{ticket}</code>
                    </p>
                    <button
                      type="button"
                      className="btn btn-s btn-sm"
                      onClick={() => {
                        setTrackId(ticket);
                        setTracked(ticket);
                        setTab('track');
                      }}
                    >
                      {L('Track this ticket', 'हा तिकीट तपासा')}
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setTicket(`HIV-GRV-${Math.floor(1000 + Math.random() * 8999)}`);
                  }}
                >
                  <div className="f-grid">
                    <div className="f-fld">
                      <label>{L('Category', 'प्रकार')}</label>
                      <select value={cat} onChange={(e) => setCat(e.target.value)}>
                        <option>Hackathon registration</option>
                        <option>Eligibility & document upload</option>
                        <option>Evaluation & scoring</option>
                        <option>Website accessibility</option>
                        <option>Partnership & general feedback</option>
                      </select>
                    </div>
                    <div className="f-fld">
                      <label>{L('Your name', 'तुमचे नाव')} *</label>
                      <input required value={name} onChange={(e) => setName(e.target.value)} />
                    </div>
                    <div className="f-fld">
                      <label>{L('Email address', 'ईमेल पत्ता')} *</label>
                      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
                    </div>
                  </div>
                  <div className="f-fld">
                    <label>{L('Description (include team ref if applicable)', 'तपशील')} *</label>
                    <textarea rows={4} required value={desc} onChange={(e) => setDesc(e.target.value)} />
                  </div>
                  <button type="submit" className="btn btn-p">
                    {L('Submit Grievance', 'तिकीट सबमिट करा')}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="wiz-card">
              <div className="f-fld">
                <label>{L('Enter Ticket Number', 'तिकीट क्रमांक टाका')}</label>
                <div style={{ display: 'flex', gap: 10 }}>
                  <input
                    placeholder="e.g. HIV-GRV-2418"
                    value={trackId}
                    onChange={(e) => setTrackId(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn btn-p"
                    onClick={() => setTracked(trackId.trim() || 'HIV-GRV-2418')}
                  >
                    {L('Track', 'तपासा')}
                  </button>
                </div>
              </div>

              {tracked && (
                <div className="timeline" style={{ marginTop: 20 }}>
                  <div className="tl-item done">
                    <strong>{L('Ticket Received', 'तिकीट प्राप्त')}</strong>
                    <span>{tracked} · {L('Assigned to HiiVE Grievance Desk', 'HiiVE तक्रार कक्षाकडे सुपूर्द')}</span>
                  </div>
                  <div className="tl-item active">
                    <strong>{L('Under Review', 'तपासणी सुरू')}</strong>
                    <span>{L('Expected SLA: 3 working days', 'अपेक्षित वेळ: ३ कामकाजाचे दिवस')}</span>
                  </div>
                  <div className="tl-item">
                    <strong>{L('Resolution Published', 'निराकरण')}</strong>
                    <span>{L('Response will be emailed to registered ID', 'उत्तर नोंदणीकृत ईमेलवर पाठवले जाईल')}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
