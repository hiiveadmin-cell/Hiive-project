import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ROLES, hackShort } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { LOGIN_PATH } from '../../lib/authPaths';
import { PortalSidebar } from '../../components/PortalSidebar';
import { UnauthorizedPathPage } from '../public/UnauthorizedPathPage';
import {
  getPortalSidebar,
  isJuryAccountVerified,
  isMentorAccountVerified,
  isRouteAllowedForPortal,
} from '../../lib/portalSidebars';

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { user, adm, signOut } = useApp();
  const loc = useLocation();
  const nav = useNavigate();
  const [sbOpen, setSbOpen] = useState(false);

  if (!user) {
    return <UnauthorizedPathPage requestedPath={loc.pathname} />;
  }

  const isMentorVerified = isMentorAccountVerified(user, adm.mentors);
  const isJuryVerified = isJuryAccountVerified(user, adm.juryMembers || []);
  if (!isRouteAllowedForPortal(loc.pathname, user, isMentorVerified, isJuryVerified)) {
    return <UnauthorizedPathPage requestedPath={loc.pathname} />;
  }

  const sidebarConfig = getPortalSidebar(user, isMentorVerified, isJuryVerified);

  const initials = user.name
    .split(/\s+/)
    .filter((w) => !w.endsWith('.'))
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const scopeLabel = user.hacks.includes('*') ? 'All hackathons' : user.hacks.map(hackShort).join(', ');

  return (
    <div className="adm-shell">
      <PortalSidebar
        config={sidebarConfig}
        open={sbOpen}
        onClose={() => setSbOpen(false)}
      />

      <div className="adm-main">
        <header className="adm-bar">
          <div className="adm-bar-l">
            <button type="button" className="adm-burger" onClick={() => setSbOpen(!sbOpen)} aria-label="Toggle sidebar">
              <Ic name="menu" size={20} />
            </button>
            <h1>{title}</h1>
          </div>

          <div className="adm-bar-r">
            <div className="adm-user">
              <span className="adm-avatar">{initials}</span>
              <div>
                <strong>{user.name}</strong>
                <span>
                  {ROLES[user.role]}
                  {user.partnerCategory ? ` (${user.partnerCategory})` : ''} · {scopeLabel}
                </span>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-s btn-sm"
              onClick={() => {
                signOut();
                nav(LOGIN_PATH);
              }}
            >
              Sign out
            </button>
          </div>
        </header>

        <div className="adm-body">{children}</div>
      </div>
    </div>
  );
}