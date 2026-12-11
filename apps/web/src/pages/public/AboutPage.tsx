import { Link } from 'react-router-dom';
import { FAC, OBJ, PILLARS } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';

export function AboutPage() {
  const { lang, L } = useApp();

  return (
    <PageTransition keyId="about">
      <section className="page-hero pattern" style={{ ['--acc' as string]: '#F2A007' }}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{L('About HiiVE', 'HiiVE विषयी')}</span>
          </nav>
          <div className="ph-row">
            <div className="ph-ic"><Ic name="info" size={32} /></div>
            <div>
              <h1>{L('About HiiVE', 'HiiVE विषयी')}</h1>
              <p className="lead">
                {L(
                  'Honourable Innovation Ideas Venture Ecosystem (HiiVE) is a Maharashtra Government initiative bringing Industry, Community, Government and Universities onto one collaborative platform.',
                  'ऑनरेबल इनोव्हेशन आयडियाज व्हेंचर इकोसिस्टम (HiiVE) हा महाराष्ट्र शासनाचा उपक्रम असून उद्योग, समुदाय, शासन आणि विद्यापीठे यांना एकाच व्यासपीठावर आणतो.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec-h">
            <span className="kicker">{L('Four pillars', 'चार स्तंभ')}</span>
            <h2>{L('The Foundation of HiiVE', 'HiiVE चे आधारस्तंभ')}</h2>
          </div>
          <div className="grid g4">
            {PILLARS.map(([ic, enN, mrN, enD, mrD]) => (
              <div key={enN} className="card">
                <div className="hexic"><Ic name={ic} size={22} /></div>
                <h3>{L(enN, mrN)}</h3>
                <p>{L(enD, mrD)}</p>
              </div>
            ))}
          </div>

          <div className="sec-h" style={{ marginTop: 48 }}>
            <span className="kicker">{L('Eight objectives', 'आठ उद्दिष्टे')}</span>
            <h2>{L('Eight Core Objectives', 'आठ मुख्य उद्दिष्टे')}</h2>
          </div>
          <div className="grid g4">
            {OBJ.map((o, i) => {
              const t = lang === 'mr' ? o.mr : o.en;
              return (
                <article key={o.ic + t.t} className="card obj-card">
                  <span className="num" aria-hidden="true">0{i + 1}</span>
                  <div className="hexic"><Ic name={o.ic} size={22} /></div>
                  <h3>{t.t}</h3>
                  <p>{t.d}</p>
                </article>
              );
            })}
          </div>

          <div className="sec-h" style={{ marginTop: 48 }}>
            <span className="kicker">{L('Infrastructure', 'पायाभूत सुविधा')}</span>
            <h2>{L('Facilities at HiiVE Centers', 'HiiVE केंद्रांवरील सुविधा')}</h2>
          </div>
          <div className="grid g3">
            {FAC.map(([ic, en, mr]) => (
              <div key={en} className="card pcard">
                <div className="hexic"><Ic name={ic} size={20} /></div>
                <h3>{L(en, mr)}</h3>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
