import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { performHeaderLogout, resolveHeaderUserAuth } from '../lib/headerUserAuth';

function UserAvatarIcon() {
  return (
    <svg
      width={20}
      height={20}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </svg>
  );
}

function DashboardIcon() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-honey-dk"
      aria-hidden="true"
    >
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </svg>
  );
}

function LoginIcon() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-honey-dk"
      aria-hidden="true"
    >
      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      <polyline points="10 17 15 12 10 7" />
      <line x1="15" x2="3" y1="12" y2="12" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-honey-dk"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" x2="9" y1="12" y2="12" />
    </svg>
  );
}

export function HeaderUserMenu({ onAction }: { onAction?: () => void }) {
  const { user, adm, signOut, L } = useApp();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const loc = useLocation();
  const authInfo = resolveHeaderUserAuth(user, adm.mentors, adm.juryMembers || []);

  useEffect(() => {
    setOpen(false);
  }, [loc.pathname]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        (document.activeElement as HTMLElement | null)?.blur();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleLogout = () => {
    setOpen(false);
    (document.activeElement as HTMLElement | null)?.blur();
    performHeaderLogout(signOut, onAction);
  };

  return (
    <div
      ref={containerRef}
      data-section="header-user-menu"
      className="group relative flex shrink-0 items-center"
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') {
          setOpen(true);
        }
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') {
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={authInfo.isLoggedIn ? `${L('Account menu', 'खाते मेनू')} — ${user?.name}` : L('Account menu', 'खाते मेनू')}
        title={authInfo.isLoggedIn ? user?.name : L('Account', 'खाते')}
        className={`relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border p-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
          authInfo.isLoggedIn
            ? 'border-honey bg-gradient-to-br from-honey-2 to-honey text-navy shadow-sm hover:-translate-y-0.5'
            : 'border-honey-3 bg-honey-soft text-ink hover:border-honey hover:bg-card'
        }`}
      >
        <UserAvatarIcon />
        {authInfo.isLoggedIn && (
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-card"
          />
        )}
      </button>

      <div
        data-section="header-user-menu-dropdown"
        role="menu"
        aria-label={L('User options', 'वापरकर्ता पर्याय')}
        className={`absolute right-0 top-full z-50 min-w-[220px] pt-2.5 transition-all duration-150 group-hover:pointer-events-auto group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 ${
          open
            ? 'pointer-events-auto visible translate-y-0 opacity-100'
            : 'pointer-events-none invisible translate-y-1.5 opacity-0'
        }`}
      >
        <div className="rounded-2xl border border-line bg-card p-1.5 shadow-hiive">
          {authInfo.isLoggedIn && user ? (
            <>
              <div className="mb-1 rounded-xl bg-honey-soft px-3 py-2">
                <div className="truncate font-heading text-xs font-bold text-ink">{user.name}</div>
                <div className="truncate text-[11px] font-medium text-muted">{user.email}</div>
              </div>
              <Link
                to={authInfo.dashboardPath}
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onAction?.();
                }}
                className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-semibold text-ink no-underline transition-colors hover:bg-honey-soft"
              >
                <DashboardIcon />
                <span>{L('Dashboard', 'डॅशबोर्ड')}</span>
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border-0 bg-transparent px-3 py-2 text-left text-sm font-semibold text-ink transition-colors hover:bg-honey-soft hover:text-saffron"
              >
                <LogoutIcon />
                <span>{L('Logout', 'लॉगआउट')}</span>
              </button>
            </>
          ) : (
            <Link
              to={authInfo.loginPath}
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onAction?.();
              }}
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-sm font-semibold text-ink no-underline transition-colors hover:bg-honey-soft"
            >
              <LoginIcon />
              <span>{L('Login', 'लॉगिन')}</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
