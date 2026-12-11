import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FAQ } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';

export function HelpPage() {
  const { lang, L } = useApp();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [q, setQ] = useState('');

  const items = FAQ.filter(([enQ, mrQ, enA, mrA]) => {
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return (
      enQ.toLowerCase().includes(s) ||
      mrQ.toLowerCase().includes(s) ||
      enA.toLowerCase().includes(s) ||
      mrA.toLowerCase().includes(s)
    );
  });

  return (
    <PageTransition keyId="help">
      <section className="page-hero pattern" style={{ ['--acc' as string]: '#F2A007' }}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{L('Help & FAQ', 'मदत व प्रश्नोत्तरे')}</span>
          </nav>
          <div className="ph-row">
            <div className="ph-ic"><Ic name="help" size={32} /></div>
            <div>
              <h1>{L('Help & Frequently Asked Questions', 'मदत व नेहमी विचारले जाणारे प्रश्न')}</h1>
              <div className="search-bar" style={{ maxWidth: 460, marginTop: 12 }}>
                <input
                  type="search"
                  placeholder={L('Search questions...', 'प्रश्न शोधा...')}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="w" style={{ maxWidth: 820 }}>
          <div className="faq-list">
            {items.map(([enQ, mrQ, enA, mrA], i) => {
              const isOpen = openIdx === i;
              return (
                <div key={enQ} className={`faq-item${isOpen ? ' open' : ''}`}>
                  <button
                    type="button"
                    className="faq-q"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : i)}
                  >
                    <span>{lang === 'mr' ? mrQ : enQ}</span>
                    <Ic name="chevd" size={16} />
                  </button>
                  {isOpen && <div className="faq-a">{lang === 'mr' ? mrA : enA}</div>}
                </div>
              );
            })}
          </div>

          <div className="info-box" style={{ marginTop: 28 }}>
            <h3>{L('Still need help?', 'अजून मदत हवी आहे का?')}</h3>
            <p>
              {L(
                'Raise a ticket through Grievance & Feedback and track its resolution online.',
                'तक्रार व अभिप्रायद्वारे तिकीट नोंदवा आणि ऑनलाइन मागोवा घ्या.'
              )}
            </p>
            <Link to="/grievance" className="btn btn-p btn-sm" style={{ marginTop: 10 }}>
              {L('Go to Grievance & Feedback', 'तक्रार व अभिप्राय पृष्ठ')}
            </Link>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
