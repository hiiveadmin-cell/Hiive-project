import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ROLES, can, hackShort } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { HiiveMark, Ic } from '../../components/Icons';

interface NavItem {
  to: string;
  label: string;
  icon: string;
  show: boolean;
}

export function AdminShell({ title, children }: { title: string; children: React.ReactNode }) {
  const { user, signOut } = useApp();
  const loc = useLocation();
  const nav = useNavigate();
  const [sbOpen, setSbOpen] = useState(false);

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  const initials = user.name
    .split(/\s+/)
    .filter((w) => !w.endsWith('.'))
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const scopeLabel = user.hacks.includes('*') ? 'All hackathons' : user.hacks.map(hackShort).join(', ');
  const isAdmin = user.role === 'admin' || user.role === 'superadmin';
  const isPartner = user.role === 'partner';

  const navItems: NavItem[] = isPartner
    ? [
        { to: '/partner/dashboard', label: 'Overview', icon: 'chart', show: true },
        { to: '/partner/mentors', label: 'Mentors', icon: 'bulb', show: true },
        { to: '/partner/jury', label: 'Jury', icon: 'users', show: true },
      ]
    : [
        { to: '/admin/dashboard', label: 'Dashboard', icon: 'chart', show: true },
        {
          to: '/admin/applications',
          label: user.role === 'mentor' ? 'My teams' : 'Applications',
          icon: 'file',
          show: user.role !== 'partner',
        },
        { to: '/admin/mentors', label: 'Mentors', icon: 'bulb', show: can('mentors', user) },
        { to: '/admin/partners', label: 'Partners', icon: 'globe', show: isAdmin },
        {
          to: '/admin/schedule',
          label: 'Evaluation schedule',
          icon: 'calendar',
          show: can('schedule', user) || can('availability', user),
        },
        {
          to: '/admin/results',
          label: 'Shortlist & results',
          icon: 'trophy',
          show: can('shortlist', user) || user.role === 'jury',
        },
        { to: '/admin/team', label: 'Team & access', icon: 'users', show: can('team', user) },
        { to: '/admin/audit', label: 'Audit log', icon: 'shield', show: can('audit', user) },
      ];

  const isNavActive = (to: string) =>
    loc.pathname === to || (to === '/admin/applications' && loc.pathname.startsWith('/admin/applications/'));

  return (
    <div className="adm-shell">
      <aside className={`adm-sb${sbOpen ? ' open' : ''}`}>
        <div className="adm-sb-top">
          <Link to="/" className="adm-brand-pill" aria-label="HiiVE — Home" style={{ textDecoration: 'none' }}>
            <HiiveMark compact />
          </Link>
          <div className="adm-console-lbl">{isPartner ? 'Partner console' : 'Admin console'}</div>
        </div>

        <nav className="adm-nav" aria-label="Console navigation">
          {navItems
            .filter((n) => n.show)
            .map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`adm-nav-item${isNavActive(item.to) ? ' act' : ''}`}
                onClick={() => setSbOpen(false)}
              >
                <Ic name={item.icon} size={17} />
                <span>{item.label}</span>
              </Link>
            ))}
        </nav>

        <div className="adm-sb-btm">
          <Link to="/" className="adm-pub-link">
            <Ic name="globe" size={15} /> <span>View public site</span>
          </Link>
          <p className="adm-timeout-note">Signed-in sessions end after 30 minutes without activity.</p>
        </div>
      </aside>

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
                nav('/admin/login');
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