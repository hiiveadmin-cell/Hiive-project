import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import type { JuryMemberRecord, MentorRecord } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { HiiveMark, Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend, setApiToken } from '../../lib/api';
import { authenticateWithPassword } from '../../lib/authLogin';
import { LOGIN_PATH } from '../../lib/authPaths';
import { resolvePostAuthPath } from '../../lib/portalRoutes';

export function JuryLoginPage() {
  const { adm, user, signInDemo, verifyCredentials, expired, L } = useApp();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const rawNext = sp.get('next');
  const safeNext = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : null;

  const postLoginPath = (
    targetUser: NonNullable<typeof user>,
    mentors = adm.mentors,
    juryMembers = adm.juryMembers || []
  ) => resolvePostAuthPath(targetUser, safeNext, mentors, juryMembers);

  const [identifier, setIdentifier] = useState('');
  const [pass, setPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [failCount, setFailCount] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [loginRedirect, setLoginRedirect] = useState<string | null>(null);

  const isLocked = Date.now() < lockUntil;

  if (user) {
    return <Navigate to={loginRedirect || postLoginPath(user)} replace />;
  }

  const submitCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');

    if (Date.now() < lockUntil) {
      const secs = Math.ceil((lockUntil - Date.now()) / 1000);
      setErr(`Sign-in locked. Try again in ${secs} seconds.`);
      return;
    }

    setLoading(true);
    try {
      const authRes = await authenticateWithPassword(identifier, pass, verifyCredentials);
      if (!authRes.ok) {
        if (authRes.countAgainstLockout) {
          const nextFails = failCount + 1;
          setFailCount(nextFails >= 5 ? 0 : nextFails);
          if (nextFails >= 5) {
            setLockUntil(Date.now() + 60 * 1000);
            setErr('5 wrong passwords. Sign-in is locked for 60 seconds.');
          } else {
            setErr(authRes.error);
          }
        } else {
          setErr(authRes.error);
        }
        return;
      }

      setFailCount(0);
      let mentorsForRoute = adm.mentors;
      let juryForRoute = adm.juryMembers || [];
      if (authRes.token) {
        setApiToken(authRes.token);
        if (
          (authRes.user.role === 'mentor' || authRes.user.role === 'jury') &&
          hasApiBackend()
        ) {
          const stateRes = await apiFetch<{
            mentors?: MentorRecord[];
            juryMembers?: JuryMemberRecord[];
          }>('/admin/state');
          if (stateRes.ok) {
            if (Array.isArray(stateRes.data.mentors)) {
              mentorsForRoute = stateRes.data.mentors;
            }
            if (Array.isArray(stateRes.data.juryMembers)) {
              juryForRoute = stateRes.data.juryMembers;
            }
          }
        }
      }

      const nextTarget = postLoginPath(authRes.user, mentorsForRoute, juryForRoute);
      setLoginRedirect(nextTarget);
      signInDemo(authRes.user.id, authRes.user);
      nav(nextTarget, { replace: true });
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition keyId="jury-login">
      <div
        data-section="jury-login-page"
        className="flex min-h-screen items-center justify-center bg-bg px-4 py-10"
      >
        <div className="w-full max-w-md rounded-2xl border border-line bg-card p-6 shadow-hiive sm:p-8">
          <div className="mb-5 flex items-center justify-between gap-3">
            <HiiveMark />
            <span className="rounded-full border border-honey-3 bg-honey-soft px-3 py-1 text-xs font-bold text-honey-dk">
              Jury Portal
            </span>
          </div>

          {expired && (
            <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-sm font-semibold text-amber-900">
              Your session has expired. Please sign in again.
            </div>
          )}

          {err && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700"
            >
              {err}
            </div>
          )}

          <h1 className="m-0 font-heading text-2xl font-bold text-ink">
            {L('Jury Member Sign In', 'परीक्षक साइन इन')}
          </h1>
          <p className="mt-1.5 mb-5 text-sm text-muted">
            Sign in with your registered jury email or User ID to access applications, scoring, and evaluation schedules.
          </p>

          <form onSubmit={(e) => void submitCreds(e)} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-muted">Email or User ID</label>
              <input
                type="text"
                required
                autoComplete="username"
                placeholder="name@organization.in or user_id"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-ink focus:border-honey focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-muted">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                  className="w-full rounded-xl border border-line bg-bg py-2.5 pr-10 pl-3 text-sm text-ink focus:border-honey focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer border-0 bg-transparent p-1 text-muted hover:text-ink"
                >
                  <Ic name={showPass ? 'eyeOff' : 'eye'} size={17} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || isLocked}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-honey bg-gradient-to-br from-honey-2 to-honey px-4 py-2.5 text-sm font-bold text-navy shadow-sm transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span>{loading ? 'Signing in...' : 'Sign in to Jury Portal'}</span>
              <Ic name="arrow" size={15} />
            </button>
          </form>

          <div className="mt-5 space-y-2 border-t border-line pt-4 text-xs text-muted">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                Applying as a Jury Member?{' '}
                <Link
                  to={
                    safeNext
                      ? `/jury/signup?next=${encodeURIComponent(safeNext)}`
                      : '/jury/signup'
                  }
                  className="font-bold text-honey-dk no-underline hover:underline"
                >
                  Register with Email OTP
                </Link>
              </span>
              <Link to="/" className="font-semibold text-ink no-underline hover:underline">
                ← View public site
              </Link>
            </div>
            <div>
              Other role?{' '}
              <Link to={LOGIN_PATH} className="font-semibold text-ink no-underline hover:underline">
                Go to general portal login
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
