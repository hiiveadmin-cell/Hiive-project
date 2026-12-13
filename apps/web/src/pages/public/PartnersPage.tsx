import { Link } from 'react-router-dom';
import { PARTNERS } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';

const LOGOS: Record<string, string> = {
  'new-partner': '/assets/logooo.jpeg',
  shivaji: '/assets/logo4.jpeg',
  dbatu: '/assets/logo5.jpeg',
};

export function PartnersPage() {
  const { lang, L } = useApp();

  return (
    <PageTransition keyId="partners">
      <section className="page-hero pattern" style={{ ['--acc' as string]: '#F2A007' }}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{L('Our Partners', 'आमचे भागीदार')}</span>
          </nav>
          <div className="ph-row">
            <div className="ph-ic"><Ic name="users" size={32} /></div>
            <div>
              <h1>{L('Our Partners', 'आमचे भागीदार')}</h1>
              <p className="lead">
                {L(
                  'Industry leaders, foundations and knowledge institutions collaborating with HiiVE to solve real problems across Maharashtra.',
                  'महाराष्ट्रातील खऱ्या समस्या सोडवण्यासाठी HiiVE सोबत काम करणारे उद्योग, संस्था आणि ज्ञान केंद्रे.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="partners-grid">
            {PARTNERS.map((p) => (
              <a
                key={p.id}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="card partner-card"
              >
                <div className="partner-logo">
                  {p.id === 'iicare' ? (
                    <img
                      src="/assets/iicare-logo.png"
                      alt="IICARE Foundation"
                      style={{ maxHeight: 110, width: 'auto', maxWidth: '100%', objectFit: 'contain' }}
                    />
                  ) : LOGOS[p.id] ? (
                    <img
                      src={LOGOS[p.id]}
                      alt={p.name}
                      style={{ maxHeight: 110, width: 'auto', maxWidth: '100%', objectFit: 'contain' }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: 110,
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src="/assets/logo.jpeg"
                        alt="Legrand"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'contain',
                          display: 'block',
                          transform: 'scale(1.3)',
                          mixBlendMode: 'multiply',
                        }}
                      />
                    </div>
                  )}
                </div>
                <span className="partner-name">{p.name}</span>
                {p.role && <span className="partner-role">{lang === 'mr' ? p.role[1] : p.role[0]}</span>}
                <span className="partner-go">
                  {lang === 'mr' ? p.go[1] : p.go[0]} <Ic name="ext" size={14} />
                </span>
              </a>
            ))}
          </div>

          <div className="card" style={{ marginTop: 32, maxWidth: 860, marginLeft: 'auto', marginRight: 'auto' }}>
            <h3>{L('Partner with HiiVE', 'HiiVE चे भागीदार व्हा')}</h3>
            <p>
              {L(
                'Have an industry challenge, CSR programme or testing facility? Co-host a hackathon or mentor teams across 36 districts.',
                'तुमच्याकडे उद्योगाचे आव्हान, CSR कार्यक्रम किंवा चाचणी सुविधा आहेत का? ३६ जिल्ह्यांतील संघांसोबत हॅकेथॉन सह-आयोजित करा.'
              )}
            </p>
            <div className="hc-act" style={{ marginTop: 14 }}>
              <Link to="/grievance" className="btn btn-navy btn-sm">
                {L('Write to HiiVE Team', 'HiiVE टीमशी संपर्क साधा')}
              </Link>
              <Link to="/hackathons/biodegradable-packaging/mentor" className="btn btn-line btn-sm">
                {L('Apply as a Mentor', 'मार्गदर्शक म्हणून अर्ज')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}