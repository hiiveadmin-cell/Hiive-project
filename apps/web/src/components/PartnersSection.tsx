import { useState, type KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { PARTNER_CATEGORIES, type PartnerCategoryId } from '../lib/partnersCatalog';
import { usePartners } from '../lib/partnersStore';
import '../styles/partnersSection.css';

export function PartnersSection() {
  const { lang, L } = useApp();
  const [activeCategory, setActiveCategory] = useState<PartnerCategoryId>('corporates');
  const { partners } = usePartners();
  const items = partners.filter((p) => p.category === activeCategory);
  const gridCols = items.length === 1 ? '1' : items.length === 2 ? '2' : '3';

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const total = PARTNER_CATEGORIES.length;
    let nextIndex = index;

    if (event.key === 'ArrowRight') nextIndex = (index + 1) % total;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + total) % total;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = total - 1;
    else return;

    event.preventDefault();
    const nextCategory = PARTNER_CATEGORIES[nextIndex].id;
    setActiveCategory(nextCategory);
    document.getElementById(`partner-tab-${nextCategory}`)?.focus();
  };

  return (
    <>
      <div className="ps-head">
        <span className="kicker">{L('Partners', 'भागीदार')}</span>
        <h2>{L('Working together', 'एकत्रित कार्य')}</h2>
        <p>
          {L(
            'Select a logo to read about the partner on its own website.',
            'भागीदाराच्या वेबसाइटवर अधिक माहिती वाचण्यासाठी लोगो निवडा.'
          )}
        </p>
      </div>

      <div className="ps-tabs-wrap">
        <div className="ps-tabs" role="tablist" aria-label={L('Partner categories', 'भागीदार श्रेणी')}>
          {PARTNER_CATEGORIES.map((category, index) => {
            const isActive = category.id === activeCategory;
            return (
              <button
                key={category.id}
                id={`partner-tab-${category.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`partner-panel-${category.id}`}
                tabIndex={isActive ? 0 : -1}
                className={isActive ? 'ps-tab on' : 'ps-tab'}
                onClick={() => setActiveCategory(category.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                <span>{lang === 'mr' ? category.label[1] : category.label[0]}</span>
                <span className="ps-tab-count">{partners.filter((p) => p.category === category.id).length}</span>
              </button>
            );
          })}
        </div>
      </div>

      <motion.div
        key={activeCategory}
        id={`partner-panel-${activeCategory}`}
        role="tabpanel"
        aria-labelledby={`partner-tab-${activeCategory}`}
        className="ps-grid"
        data-cols={gridCols}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
      >
        {items.map((partner) => (
          <a
            key={partner.id}
            href={partner.url}
            target="_blank"
            rel="noopener noreferrer"
            className="ps-card"
            aria-label={`${partner.name} — ${lang === 'mr' ? partner.go[1] : partner.go[0]}`}
          >
            {partner.logo && (
              <div className={partner.logoStyle === 'legrand' ? 'ps-logo ps-logo--legrand' : 'ps-logo'}>
                <img src={partner.logo} alt={partner.logoAlt} />
              </div>
            )}
            <span className="ps-name">{partner.name}</span>
            {partner.role && <span className="ps-role">{lang === 'mr' ? partner.role[1] : partner.role[0]}</span>}
            <span className="ps-go">{lang === 'mr' ? partner.go[1] : partner.go[0]}</span>
          </a>
        ))}
      </motion.div>
    </>
  );
}