import { Link, useLocation } from 'react-router-dom';
import { HiiveMark, Ic } from './Icons';
import type { PortalSidebarConfig } from '../lib/portalSidebars';
import '../styles/mentorPersonalDetails.css';

export function PortalSidebar({
  config,
  open,
  onClose,
}: {
  config: PortalSidebarConfig;
  open: boolean;
  onClose: () => void;
}) {
  const loc = useLocation();

  const isNavActive = (to: string) =>
    loc.pathname === to ||
    (to.endsWith('/teams') && (loc.pathname.startsWith(`${to}/`) || loc.pathname.startsWith('/jury/applications'))) ||
    (to.endsWith('/applications') && loc.pathname.startsWith(`${to}/`)) ||
    (to.endsWith('/mentors') && loc.pathname.startsWith(`${to}/`)) ||
    (to.endsWith('/jury') && loc.pathname.startsWith(`${to}/`));

  return (
    <aside className={`adm-sb${open ? ' open' : ''}`}>
      <div className="adm-sb-top">
        <Link
          to="/"
          className="adm-brand-pill"
          aria-label="HiiVE — Home"
          style={{ textDecoration: 'none' }}
        >
          <HiiveMark compact />
        </Link>
        <div className="adm-console-lbl">{config.portalLabel}</div>
      </div>

      <nav className="adm-nav" aria-label="Console navigation">
        {config.items.map((item) => {
          if (item.disabled) {
            return (
              <div
                key={item.to}
                className="adm-nav-item locked"
                aria-disabled="true"
                title="Locked until your mentor application is verified"
              >
                <Ic name={item.icon} size={17} />
                <span>{item.label}</span>
                <Ic name="lock" size={14} className="adm-nav-lock" />
              </div>
            );
          }

          return (
            <Link
              key={item.to}
              to={item.to}
              className={`adm-nav-item${isNavActive(item.to) ? ' act' : ''}`}
              onClick={onClose}
            >
              <Ic name={item.icon} size={17} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {config.lockHint && <p className="adm-sb-lock-note">{config.lockHint}</p>}
      </nav>

      <div className="adm-sb-btm">
        <Link to="/" className="adm-pub-link">
          <Ic name="globe" size={15} /> <span>View public site</span>
        </Link>
      </div>
    </aside>
  );
}
