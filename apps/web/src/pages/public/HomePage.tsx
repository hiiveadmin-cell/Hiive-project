import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { DOM, HACKS, OBJ, PILLARS } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { Honeycomb } from '../../components/Honeycomb';
import { IgEco, IgJourney } from '../../components/Infographics';
import { HiiveMark, Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';

export function HomePage() {
  const { lang, L } = useApp();
  const [objOpen, setObjOpen] = useState(false);
  const objRef = useRef<HTMLElement>(null);

  const toggleObjectives = () => {
    const next = !objOpen;
    setObjOpen(next);
    if (next) {
      setTimeout(() => objRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    }
  };

  return (
    <PageTransition keyId="home">
      {/* Dark Navy Hex-Pattern Hero matching original */}
      <section className="hero pattern">
        <div className="wrap hero-g">
          <div>
            <h1>
              {lang === 'mr' ? (
                <>
                  जिथे कल्पनांना मिळते त्यांचे <em>HiiVE</em>
                </>
              ) : (
                <>
                  Where ideas find their <em>HiiVE</em>
                </>
              )}
            </h1>
            <p className="lead">
              {L(
                'HiiVE brings its four pillars — Industry, Community, Government and Universities — together on one platform, so individuals, researchers and scientists can turn new ideas into reality without worrying about infrastructure.',
                'HiiVE उद्योग, समुदाय, शासन आणि विद्यापीठे या चार स्तंभांना एकाच व्यासपीठावर एकत्र आणते — जेणेकरून व्यक्ती, संशोधक आणि शास्त्रज्ञ पायाभूत सुविधांची चिंता न करता नव्या कल्पना प्रत्यक्षात आणू शकतील.'
              )}
            </p>
            <ul className="pillars" aria-label={L('The four pillars of HiiVE', 'HiiVE चे चार स्तंभ')}>
              {PILLARS.map((p) => (
                <li key={p[1]}>
                  <Ic name={p[0]} size={16} /> {L(p[1], p[2])}
                </li>
              ))}
            </ul>
            <div className="cta-row">
              <Link className="btn btn-honey" to="/visit">
                <Ic name="calendar" size={18} /> {L('Book a Center Visit', 'केंद्र भेट बुक करा')}
              </Link>
              <Link className="btn btn-ghost" to="/hackathons">
                <Ic name="trophy" size={18} /> {L('Explore Hackathons', 'हॅकेथॉन पाहा')}
              </Link>
            </div>
            <ul className="stats">
              <li><b>5</b><span>{L('Focus domains', 'केंद्रित क्षेत्रे')}</span></li>
              <li><b>8</b><span>{L('Guiding objectives', 'मार्गदर्शक उद्दिष्टे')}</span></li>
              <li><b>4</b><span>{L('Pillars, one HiiVE', 'स्तंभ, एक HiiVE')}</span></li>
              <li><b>0</b><span>{L('Infrastructure worries', 'पायाभूत सुविधांची चिंता')}</span></li>
            </ul>
          </div>

          <Honeycomb onCenterClick={toggleObjectives} />
        </div>
      </section>

      {/* Collapsible 8 Objectives Grid (toggled by clicking HiiVE center octagon) */}
      {objOpen && (
        <section id="objectives" className="objs" ref={objRef} aria-labelledby="objT">
          <div className="wrap">
            <div className="sec-h">
              <span className="kicker">
                <Ic name="target" size={16} /> {L('Why HiiVE exists', 'HiiVE का?')}
              </span>
              <h2 id="objT">{L('The HiiVE objectives', 'HiiVE ची उद्दिष्टे')}</h2>
              <p>
                {L(
                  'Eight principles that shape every programme, center and challenge.',
                  'प्रत्येक कार्यक्रम, केंद्र आणि आव्हानाला दिशा देणारी आठ तत्त्वे.'
                )}
              </p>
            </div>
            <div className="grid g4">
              {OBJ.map((o, i) => {
                const t = lang === 'mr' ? o.mr : o.en;
                return (
                  <article key={o.ic + i} className="card obj-card">
                    <span className="num" aria-hidden="true">0{i + 1}</span>
                    <div className="hexic"><Ic name={o.ic} size={22} /></div>
                    <h3>{t.t}</h3>
                    <p>{t.d}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Infographics */}
      <section className="sec">
        <div className="wrap">
          <div className="sec-h">
            <span className="kicker">{L('HiiVE at a glance', 'HiiVE एका दृष्टिक्षेपात')}</span>
            <h2>{L('From your idea to real-world impact', 'तुमच्या कल्पनेपासून प्रत्यक्ष परिणामापर्यंत')}</h2>
            <p>
              {L(
                'HiiVE takes care of the infrastructure so you can take care of the innovation.',
                'पायाभूत सुविधांची जबाबदारी HiiVE ची — तुम्ही नवोन्मेषावर लक्ष द्या.'
              )}
            </p>
          </div>
          <div className="ig-wrap">
            <IgJourney />
            <IgEco />
          </div>
        </div>
      </section>

      {/* Four Pillars Hub */}
      <section className="sec alt">
        <div className="wrap">
          <div className="sec-h c">
            <span className="kicker">{L('One ecosystem', 'एक परिसंस्था')}</span>
            <h2>{L('The four pillars of HiiVE', 'HiiVE चे चार स्तंभ')}</h2>
            <p>
              {L(
                'Industry, Community, Government and Universities — each one a pillar, together a structure stronger than any one of them.',
                'उद्योग, समुदाय, शासन आणि विद्यापीठे — प्रत्येक एक स्तंभ, आणि एकत्र येऊन कोणत्याही एकापेक्षा मजबूत रचना.'
              )}
            </p>
          </div>
          <div className="hub">
            <div className="hub-col l">
              {PILLARS.slice(0, 2).map(([ic, enN, mrN, enD, mrD]) => (
                <div key={enN} className="card pcard pillar">
                  <div className="hexic"><Ic name={ic} size={22} /></div>
                  <div>
                    <h3>{L(enN, mrN)}</h3>
                    <p>{L(enD, mrD)}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="hub-core">
              <div>
                <span className="core-logo"><HiiveMark compact /></span>
                <span>{L('4 pillars, one hive', '४ स्तंभ, एक पोळे')}</span>
              </div>
            </div>
            <div className="hub-col">
              {PILLARS.slice(2).map(([ic, enN, mrN, enD, mrD]) => (
                <div key={enN} className="card pcard pillar">
                  <div className="hexic"><Ic name={ic} size={22} /></div>
                  <div>
                    <h3>{L(enN, mrN)}</h3>
                    <p>{L(enD, mrD)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Focus Domains (6 cards matching original screenshot!) */}
      <section className="sec">
        <div className="wrap">
          <div className="sec-h">
            <span className="kicker">{L('Focus domains', 'केंद्रित क्षेत्रे')}</span>
            <h2>{L('Where HiiVE is building today', 'HiiVE सध्या कोणत्या क्षेत्रांत काम करते')}</h2>
            <p>
              {L(
                'Pick a domain to see focus areas, facilities and open challenges.',
                'केंद्रित विषय, सुविधा आणि खुली आव्हाने पाहण्यासाठी क्षेत्र निवडा.'
              )}
            </p>
          </div>
          <div className="grid g3">
            {Object.keys(DOM).map((k) => {
              const d = DOM[k];
              const txt = lang === 'mr' ? d.mr : d.en;
              return (
                <Link
                  key={k}
                  className="card dcard"
                  to={`/domains/${k}`}
                  style={{ ['--acc' as string]: d.c }}
                >
                  <div className="hexic"><Ic name={d.ic} size={24} /></div>
                  <h3>{txt.n}</h3>
                  <p>{txt.i}</p>
                  <span className="more">
                    {L('Explore', 'पाहा')} <Ic name="arrow" size={16} />
                  </span>
                </Link>
              );
            })}
            <Link
              className="card dcard"
              to="/grievance"
              style={{ ['--acc' as string]: '#8A93A6' }}
            >
              <div className="hexic"><Ic name="bulb" size={24} /></div>
              <h3>{L('Suggest a domain', 'नवीन क्षेत्र सुचवा')}</h3>
              <p>
                {L(
                  'Working on something that fits none of these? Tell us through the feedback form.',
                  'तुमचे काम यापैकी कोणत्याही क्षेत्रात बसत नाही? अभिप्राय फॉर्मद्वारे कळवा.'
                )}
              </p>
              <span className="more">
                {L('Share feedback', 'अभिप्राय द्या')} <Ic name="arrow" size={16} />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Hackathons */}
      <section className="sec alt" id="hackathons-home">
        <div className="wrap">
          <div className="sec-h">
            <span className="kicker">{L('Hackathons', 'हॅकेथॉन')}</span>
            <h2>{L('Come together. Build. Win.', 'एकत्र या. घडवा. जिंका.')}</h2>
            <p>
              {L(
                'Open challenges backed by HiiVE infrastructure and mentors.',
                'HiiVE च्या पायाभूत सुविधा आणि मार्गदर्शकांच्या पाठबळासह खुली आव्हाने.'
              )}
            </p>
          </div>
          <div className="grid g2">
            {HACKS.filter((h) => h.id === 'biodegradable-packaging').map((h) => {
              const t = lang === 'mr' ? h.mr : h.en;
              const D = DOM[h.dom];
              const isOpen = h.st === 'open';
              return (
                <article
                  key={h.id}
                  className="card hcard hov"
                  style={{ ['--acc' as string]: D.c }}
                >
                  <div className="hc-top">
                    <span className={`pill ${isOpen ? 'open' : 'soon'}`}>
                      {isOpen ? L('Open for registration', 'नोंदणीसाठी खुले') : L('Opening soon', 'लवकरच सुरू')}
                    </span>
                    <span className="dtag">
                      <Ic name={D.ic} size={14} /> {lang === 'mr' ? D.mr.n : D.en.n}
                    </span>
                  </div>
                 <h3 style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
  <span
    style={{
      width: 140,
      height: 48,
      background: '#fff',
      borderRadius: 10,
      overflow: 'hidden',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
      border: '1px solid rgba(0,0,0,0.06)',
      flexShrink: 0,
    }}
  >
    <img
      src="/assets/logo.jpeg"
      alt="Legrand logo"
      style={{
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        display: 'block',
        transform: 'scale(2.6)',
        mixBlendMode: 'multiply',
      }}
    />
  </span>
  <Link
    className="hc-link"
    to={`/hackathons/${h.id}/register`}
    style={{ textDecoration: 'none', flex: 1, minWidth: 200 }}
  >
    {t.n}
  </Link>
</h3>
                  <p>{t.d}</p>
                  <div className="phases">
                    {t.ph.map((p) => (
                      <span key={p}>{p}</span>
                    ))}
                  </div>
                  <div className="meta">
                    <div><Ic name="users" size={16} /><span>{t.who}</span></div>
                    <div><Ic name="calendar" size={16} /><span>{t.when}</span></div>
                  </div>
                  <div className="hc-act">
                    <Link className="btn btn-navy btn-sm" to={`/hackathons/${h.id}/register`}>
                      {isOpen ? L('Register now', 'आत्ता नोंदणी करा') : L('Register interest', 'आगाऊ नोंदणी करा')}
                    </Link>
                    {h.id === 'biodegradable-packaging' && (
                      <>
                        <Link className="btn btn-line btn-sm" to="/hackathons/biodegradable-packaging/guide">
                          <Ic name="shield" size={15} /> {L('Participant guide', 'सहभागी मार्गदर्शिका')}
                        </Link>
                        <Link className="btn btn-line btn-sm" to="/hackathons/biodegradable-packaging/rulebook">
                          <Ic name="file" size={15} /> {L('Rule Book', 'नियमपुस्तिका')}
                        </Link>
                      </>
                    )}
                    <Link className="btn btn-line btn-sm" to={`/hackathons/${h.id}/results`}>
                      {L('Results', 'निकाल')}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quick Services dark navy tiles matching screenshot bbdd4a0d.jpg */}
      <section className="sec">
        <div className="wrap">
          <div className="sec-h">
            <span className="kicker">{L('Quick services', 'जलद सेवा')}</span>
            <h2>{L('What would you like to do?', 'तुम्हाला काय करायचे आहे?')}</h2>
          </div>
          <div className="qs">
            <Link className="qtile" to="/visit">
              <Ic name="calendar" size={26} />
              <b>{L('Book a center visit', 'केंद्र भेट बुक करा')}</b>
              <small>{L('Locations TBD — request now', 'ठिकाणे लवकरच — आत्ता विनंती करा')}</small>
            </Link>
            <Link className="qtile" to="/hackathons/biodegradable-packaging/register">
              <Ic name="file" size={26} />
              <b>{L('Register for a hackathon', 'हॅकेथॉनसाठी नोंदणी')}</b>
              <small>{L('Individuals & teams', 'वैयक्तिक व संघ')}</small>
            </Link>
            <Link className="qtile" to="/hackathons/results">
              <Ic name="trophy" size={26} />
              <b>{L('Hackathon results', 'हॅकेथॉन निकाल')}</b>
              <small>{L('Winners & shortlists', 'विजेते व निवड यादी')}</small>
            </Link>
            <Link className="qtile" to="/grievance">
              <Ic name="msg" size={26} />
              <b>{L('Grievance & feedback', 'तक्रार व अभिप्राय')}</b>
              <small>{L('Get a trackable ticket', 'मागोवा घेता येणारे तिकीट')}</small>
            </Link>
            <Link className="qtile" to="/help">
              <Ic name="help" size={26} />
              <b>{L('Help desk', 'मदत केंद्र')}</b>
              <small>{L('FAQs & contacts', 'प्रश्नोत्तरे व संपर्क')}</small>
            </Link>
          </div>
        </div>
      </section>

      {/* Full-width Yellow CTA Band matching screenshot bbdd4a0d.jpg */}
      <section className="cta-band">
        <div className="wrap cta-in">
          <div>
            <h2>{L('Have an idea? HiiVE has the space.', 'कल्पना आहे? HiiVE कडे जागा आहे.')}</h2>
            <p>
              {L(
                'Visit a HiiVE center or join a hackathon — infrastructure is on us.',
                'HiiVE केंद्राला भेट द्या किंवा हॅकेथॉनमध्ये सहभागी व्हा — पायाभूत सुविधा आमच्याकडून.'
              )}
            </p>
          </div>
          <div className="btns">
            <Link className="btn btn-navy" to="/visit">
              <Ic name="calendar" size={18} /> {L('Book a Visit', 'भेट बुक करा')}
            </Link>
            <Link className="btn btn-line" to="/hackathons">
              {L('Register for a hackathon', 'हॅकेथॉन नोंदणी')}
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
