import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { DOM, HACKS } from '@hiive/shared';
import { apiFetch, getApiToken, hasApiBackend } from '../lib/api';
import { useApp } from '../context/AppContext';
import { HiiveMark, Ic } from './Icons';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const { lang, setLang, fs, setFs, hc, setHc, L, user, signOut } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openDrop, setOpenDrop] = useState<string | null>(null);
  const loc = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
    setOpenDrop(null);
  }, [loc.pathname]);

  const domKeys = Object.keys(DOM);
  const p = loc.pathname;
  const cur = (k: string) => {
    if (k === 'home' && p === '/') return 'cur';
    if (k === 'domain' && p.startsWith('/domains')) return 'cur';
    if (k === 'hackathons' && p.startsWith('/hackathons')) return 'cur';
    if (p === `/${k}`) return 'cur';
    return '';
  };

  const isAdminRole = Boolean(user && (user.role === 'admin' || user.role === 'superadmin'));
  const showLogout = Boolean(user && !isAdminRole);
  const loginTarget = isAdminRole ? '/admin/dashboard' : '/admin/login';

  const handleLogout = () => {
    if (hasApiBackend() && getApiToken()) {
      void apiFetch('/auth/logout', { method: 'POST' });
    }
    signOut();
    setDrawerOpen(false);
  };
  const visibleHacks = HACKS.filter((h) => h.id === 'biodegradable-packaging');

  const tickerItems: Array<[string, string]> = [
    [
      L(
        'Legrand-HiiVE Sustainable Packaging Solutions Challenge — Phase 1 opens November 2026',
        'लेग्रँड-HiiVE शाश्वत पॅकेजिंग उपाय आव्हान — टप्पा 1 नोव्हेंबर 2026 मध्ये सुरू'
      ),
      '/hackathons/biodegradable-packaging/register',
    ],
    [
      L(
        'HiiVE Center visit booking is live — center locations to be announced',
        'HiiVE केंद्र भेट बुकिंग सुरू — केंद्रांची ठिकाणे लवकरच जाहीर'
      ),
      '/visit',
    ],
    [
      L(
        'Share your ideas, grievances and feedback with us',
        'तुमच्या कल्पना, तक्रारी आणि अभिप्राय आम्हाला कळवा'
      ),
      '/grievance',
    ],
  ];

  const scrollToMain = () => {
    const el = document.getElementById('main-content');
    if (el) {
      el.focus();
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div>
      {/* Accessibility topbar matching original */}
      <div className="topbar">
        <div className="wrap tb">
          <div className="tb-r">
            <button type="button" className="skip" onClick={scrollToMain}>
              {L('Skip to main content', 'मुख्य मजकुराकडे जा')}
            </button>
            <span className="tb-lbl">{L('Text size', 'मजकूर आकार')}</span>
            <div className="seg" role="group" aria-label={L('Text size', 'मजकूर आकार')}>
              {(['sm', 'md', 'lg'] as const).map((sz, i) => (
                <button
                  key={sz}
                  type="button"
                  className={fs === sz ? 'on' : ''}
                  onClick={() => setFs(sz)}
                  aria-label={sz === 'sm' ? 'Decrease text size' : sz === 'md' ? 'Normal text size' : 'Increase text size'}
                >
                  {i === 0 ? 'A-' : i === 1 ? 'A' : 'A+'}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="ct"
              aria-pressed={hc}
              onClick={() => setHc(!hc)}
            >
              <Ic name="contrast" size={14} />
              <span>{L('Contrast', 'कॉन्ट्रास्ट')}</span>
            </button>
            <div className="seg" role="group" aria-label="Language / भाषा">
              <button
                type="button"
                className={lang === 'en' ? 'on' : ''}
                onClick={() => setLang('en')}
              >
                English
              </button>
              <button
                type="button"
                className={lang === 'mr' ? 'on' : ''}
                onClick={() => setLang('mr')}
              >
                मराठी
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main sticky header */}
      <header className="hdr">
        <div className="wrap hd">
          <Link to="/" className="brand" aria-label={`HiiVE — ${L('Home', 'मुख्यपृष्ठ')}`}>
            <HiiveMark />
            <span className="bt bt-sub">
              <small>High Impact and Innovation Venture Ecosystem</small>
            </span>
          </Link>

          <nav className="nav" aria-label={L('Main', 'मुख्य')}>
            <ul>
              <li className={cur('home')}>
                <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
              </li>

              <li
                className={`has-dd ${cur('domain')} ${openDrop === 'dom' ? 'open' : ''}`}
                onMouseEnter={() => setOpenDrop('dom')}
                onMouseLeave={() => setOpenDrop(null)}
              >
                <button
                  type="button"
                  className="ddb"
                  aria-expanded={openDrop === 'dom'}
                  onClick={() => setOpenDrop(openDrop === 'dom' ? null : 'dom')}
                >
                  {L('Domains', 'क्षेत्रे')} <Ic name="chev" size={16} />
                </button>
                <div className="dd">
                  {domKeys.map((k) => (
                    <Link key={k} to={`/domains/${k}`}>
                      <Ic name={DOM[k].ic} size={18} />
                      <span>{lang === 'mr' ? DOM[k].mr.n : DOM[k].en.n}</span>
                    </Link>
                  ))}
                </div>
              </li>

              <li
                className={`has-dd ${cur('hackathons')} ${openDrop === 'hack' ? 'open' : ''}`}
                onMouseEnter={() => setOpenDrop('hack')}
                onMouseLeave={() => setOpenDrop(null)}
              >
                <button
                  type="button"
                  className="ddb"
                  aria-expanded={openDrop === 'hack'}
                  onClick={() => setOpenDrop(openDrop === 'hack' ? null : 'hack')}
                >
                  {L('Hackathons', 'हॅकेथॉन')} <Ic name="chev" size={16} />
                </button>
                <div className="dd dd-hk">
                  {visibleHacks.map((h) => (
                    <Link key={h.id} to={`/hackathons/${h.id}/register`}>
                      <Ic name={DOM[h.dom].ic} size={18} />
                      <span>{lang === 'mr' ? h.mr.n : h.en.n}</span>
                    </Link>
                  ))}
                  <Link to="/hackathons/biodegradable-packaging/guide">
                    <Ic name="shield" size={18} />
                    <span>{L('Legrand Participant Guide', 'लेग्रँड सहभागी मार्गदर्शिका')}</span>
                  </Link>
                  <Link to="/hackathons/results">
                    <Ic name="trophy" size={18} />
                    <span>{L('Results & Shortlists', 'निकाल आणि निवड यादी')}</span>
                  </Link>
                </div>
              </li>

              <li className={cur('events')}>
                <Link to="/events">{L('Events', 'कार्यक्रम')}</Link>
              </li>

              <li className="nav-team">
                {showLogout ? (
                  <button type="button" className="ddb" onClick={handleLogout}>
                    <Ic name="shield" size={15} /> {L('Logout', 'लॉगआउट')}
                  </button>
                ) : (
                  <Link to={loginTarget}>
                    <Ic name="shield" size={15} /> {L('Login', 'लॉगिन')}
                  </Link>
                )}
              </li>

              <li className={cur('partners')}>
                <Link to="/partners">{L('Our Partners', 'आमचे भागीदार')}</Link>
              </li>

              <li className={cur('about')}>
                <Link to="/about">{L('About', 'आमच्याविषयी')}</Link>
              </li>

              <li className={cur('help')}>
                <Link to="/help">{L('Help', 'मदत')}</Link>
              </li>

              <li className={cur('grievance')}>
                <Link to="/grievance">{L('Grievance & Feedback', 'तक्रार व अभिप्राय')}</Link>
              </li>
            </ul>
          </nav>

          <Link to="/visit" className="btn btn-honey btn-sm hd-cta">
            <Ic name="calendar" size={17} /> {L('Book a Visit', 'भेट बुक करा')}
          </Link>

          <button
            type="button"
            className="burger"
            aria-label={L('Menu', 'मेनू')}
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(!drawerOpen)}
          >
            <Ic name={drawerOpen ? 'x' : 'menu'} size={24} />
          </button>
        </div>

        {/* Mobile Drawer */}
        <div className="drawer" hidden={!drawerOpen}>
          <nav aria-label={L('Mobile', 'मोबाइल')}>
            <Link to="/"><Ic name="globe" size={18} />{L('Home', 'मुख्यपृष्ठ')}</Link>
            <Link to="/visit"><Ic name="calendar" size={18} />{L('Book a HiiVE Center Visit', 'HiiVE केंद्र भेट बुक करा')}</Link>
            <div className="grp">{L('Domains', 'क्षेत्रे')}</div>
            <div className="sub">
              {domKeys.map((k) => (
                <Link key={k} to={`/domains/${k}`}>
                  <Ic name={DOM[k].ic} size={18} />
                  <span>{lang === 'mr' ? DOM[k].mr.n : DOM[k].en.n}</span>
                </Link>
              ))}
            </div>
            <div className="grp">{L('Hackathons', 'हॅकेथॉन')}</div>
            <div className="sub">
              {visibleHacks.map((h) => (
                <Link key={h.id} to={`/hackathons/${h.id}/register`}>
                  <Ic name={DOM[h.dom].ic} size={18} />
                  <span>{lang === 'mr' ? h.mr.n : h.en.n}</span>
                </Link>
              ))}
            </div>
            <Link to="/events"><Ic name="calendar" size={18} />{L('Events', 'कार्यक्रम')}</Link>
            {showLogout ? (
              <button type="button" className="drawer-btn" onClick={handleLogout}>
                <Ic name="shield" size={18} />{L('Logout', 'लॉगआउट')}
              </button>
            ) : (
              <Link to={loginTarget}><Ic name="shield" size={18} />{L('Login', 'लॉगिन')}</Link>
            )}
            <div className="grp">{L('More', 'अधिक')}</div>
            <Link to="/partners"><Ic name="users" size={18} />{L('Our Partners', 'आमचे भागीदार')}</Link>
            <Link to="/about"><Ic name="info" size={18} />{L('About', 'आमच्याविषयी')}</Link>
            <Link to="/help"><Ic name="help" size={18} />{L('Help', 'मदत')}</Link>
            <Link to="/grievance"><Ic name="msg" size={18} />{L('Grievance & Feedback', 'तक्रार व अभिप्राय')}</Link>
          </nav>
        </div>
      </header>

      {/* What's new scrolling marquee ticker matching original */}
      <div className="ticker" role="region" aria-label={L("What's new", 'नवीन काय')}>
        <div className="tk-l">
          <Ic name="megaphone" size={16} /> {L("What's new", 'नवीन')}
        </div>
        <div className="tk-v">
          <div className="tk-track">
            {tickerItems.map(([t, to], idx) => (
              <Link key={`a-${idx}`} to={to}>
                {t}
              </Link>
            ))}
            <span aria-hidden="true" style={{ display: 'contents' }}>
              {tickerItems.map(([t, to], idx) => (
                <Link key={`b-${idx}`} to={to} tabIndex={-1}>
                  {t}
                </Link>
              ))}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>

      {/* Original Navy Footer */}
      <footer className="ftr">
        <div className="wrap">
          <div className="fcols">
            <div>
              <Link to="/" className="brand" aria-label={`HiiVE — ${L('Home', 'मुख्यपृष्ठ')}`}>
                <span className="logo-plate">
                  <HiiveMark compact />
                </span>
              </Link>
              <p style={{ margin: '12px 0 .75rem' }}>
                {L(
                  'Bringing platforms together to turn new ideas into reality — with the space and infrastructure innovators need.',
                  'नव्या कल्पना प्रत्यक्षात आणण्यासाठी व्यासपीठांना एकत्र आणणे — नवोन्मेषकांना आवश्यक जागा आणि पायाभूत सुविधांसह.'
                )}
              </p>
            </div>
            <div>
              <h4>{L('Explore', 'पाहा')}</h4>
              <ul>
                <li><Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link></li>
                <li><Link to="/about">{L('About HiiVE', 'HiiVE विषयी')}</Link></li>
                <li><Link to="/partners">{L('Our Partners', 'आमचे भागीदार')}</Link></li>
                <li><Link to="/visit">{L('Book a Center Visit', 'केंद्र भेट बुक करा')}</Link></li>
                {visibleHacks.map((h) => (
                  <li key={h.id}>
                    <Link to={`/hackathons/${h.id}/register`}>{lang === 'mr' ? h.mr.n : h.en.n}</Link>
                  </li>
                ))}
                <li><Link to="/events">{L('Events', 'कार्यक्रम')}</Link></li>
              </ul>
            </div>
            <div>
              <h4>{L('Domains', 'क्षेत्रे')}</h4>
              <ul>
                {domKeys.map((k) => (
                  <li key={k}>
                    <Link to={`/domains/${k}`}>{lang === 'mr' ? DOM[k].mr.n : DOM[k].en.n}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4>{L('Support', 'सहाय्य')}</h4>
              <ul>
                <li><Link to="/help">{L('Help & FAQs', 'मदत व प्रश्नोत्तरे')}</Link></li>
                <li><Link to="/grievance">{L('Grievance & Feedback', 'तक्रार व अभिप्राय')}</Link></li>
                <li><Link to="/grievance">{L('Track your request', 'विनंतीची स्थिती पाहा')}</Link></li>
                <li className="soon">{L('Privacy policy (coming soon)', 'गोपनीयता धोरण (लवकरच)')}</li>
                <li className="soon">{L('Terms of use (coming soon)', 'वापराच्या अटी (लवकरच)')}</li>
              </ul>
            </div>
          </div>
          <div className="fbot">
            <span>© 2026 HiiVE. {L('All rights reserved.', 'सर्व हक्क राखीव.')}</span>
            <Link className="ftr-staff" to={loginTarget}>
              <Ic name="shield" size={14} /> {L('HiiVE team login', 'HiiVE टीम लॉगिन')}
            </Link>
            <span>{L('Last updated: 12 October 2026', 'शेवटचे अद्यतन: १२ ऑक्टोबर २०२६')}</span>
            <span>
              {L('Made with love for the planet by ', 'पृथ्वीवरील प्रेमाने बनवले — ')}
              <a
                href="https://www.rayeva.com/"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  verticalAlign: 'middle',
                  color: 'inherit',
                }}
              >
                <img
                  src="/assets/favicon.ico"
                  alt=""
                  width={18}
                  height={18}
                />
                <span style={{ textDecoration: 'underline' }}>Rayeva</span>
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}