import { Link, useParams } from 'react-router-dom';
import { DOM, HACKS } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';

export function DomainPage() {
  const { key = 'ai' } = useParams();
  const { lang, L } = useApp();
  const d = DOM[key] || DOM.ai;
  const txt = lang === 'mr' ? d.mr : d.en;
  const domHacks = HACKS.filter((h) => h.id === 'biodegradable-packaging' && h.dom === key);

  return (
    <PageTransition keyId={`dom-${key}`}>
      <section className="page-hero pattern" style={{ ['--acc' as string]: d.c }}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
            <span aria-hidden="true">/</span>
            <span>{L('Domains', 'क्षेत्रे')}</span>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{txt.n}</span>
          </nav>

          <div className="ph-row">
            <div className="ph-ic"><Ic name={d.ic} size={32} /></div>
            <div>
              <h1>{txt.n}</h1>
              <p className="lead">{txt.i}</p>
            </div>
          </div>

          <div className="dom-tabs">
            {Object.keys(DOM).map((k) => (
              <Link key={k} to={`/domains/${k}`} className={k === key ? 'on' : ''}>
                {lang === 'mr' ? DOM[k].mr.n : DOM[k].en.n}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className="sec-h">
            <span className="kicker">{L('Focus areas', 'मुख्य उप-क्षेत्रे')}</span>
            <h2>{txt.n}</h2>
          </div>
          <div className="grid g2">
            {txt.f.map(([title, desc]) => (
              <div key={title} className="card dcard" style={{ ['--acc' as string]: d.c }}>
                <h3>{title}</h3>
                <p>{desc}</p>
              </div>
            ))}
          </div>

          {domHacks.length > 0 && (
            <div style={{ marginTop: 40 }}>
              <div className="sec-h">
                <span className="kicker">{L('Challenges', 'आव्हाने')}</span>
                <h2>{L('Hackathons in this Domain', 'या क्षेत्रातील हॅकेथॉन')}</h2>
              </div>
              <div className="grid g2">
                {domHacks.map((h) => {
                  const ht = lang === 'mr' ? h.mr : h.en;
                  return (
                    <div key={h.id} className="card hcard hov" style={{ ['--acc' as string]: d.c }}>
                      <h3>{ht.n}</h3>
                      <p>{ht.d}</p>
                      <div className="hc-act" style={{ marginTop: 14 }}>
                        <Link to={`/hackathons/${h.id}/register`} className="btn btn-navy btn-sm">
                          {L('Register team', 'संघ नोंदणी')} <Ic name="arrow" size={14} />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
