import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { HiiveMark, Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend, setApiToken } from '../../lib/api';
import { authenticateWithPassword } from '../../lib/authLogin';
import { SIGNUP_PATH } from '../../lib/authPaths';
import { resolvePostAuthPath } from '../../lib/portalRoutes';
import type { JuryMemberRecord, MentorRecord } from '@hiive/shared';

export function AdminLoginPage() {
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
    <PageTransition keyId="adm-login">
      <div className="adm-login-wrap">
        <div className="adm-login-card">
          <div className="adm-login-hd">
            <HiiveMark />
            <span className="pill soon">Admin Console</span>
          </div>

          {expired && (
            <div className="adm-alert warn">
              Your session has expired. Please sign in again.
            </div>
          )}

          {err && <div className="adm-alert err">{err}</div>}

          <form onSubmit={submitCreds}>
            <h1>{L('Sign in to HiiVE Console', 'HiiVE कन्सोलमध्ये साइन इन करा')}</h1>
            <p className="muted">
              Enter your registered email or User ID and password to sign in.
            </p>

            <div className="f-fld">
              <label>Email or User ID</label>
              <input
                type="text"
                required
                autoComplete="username"
                placeholder="name@organization.in or user_id"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>
            <div className="f-fld">
              <label>Password</label>
              <div className="pw-wrap">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={pass}
                  onChange={(e) => setPass(e.target.value)}
                />
                <button
                  type="button"
                  className="pw-eye"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  <Ic name={showPass ? 'eyeOff' : 'eye'} size={17} />
                </button>
              </div>
            </div>
            <button type="submit" className="btn btn-p" style={{ width: '100%' }} disabled={loading || isLocked}>
              {loading ? 'Signing in...' : 'Continue to Login'} <Ic name="arrow" size={15} />
            </button>
          </form>

          <div className="demo-drawer" style={{ marginTop: 18 }}>
            <div className="demo-hd">
              <span>
                New team member?{' '}
                <Link to={safeNext ? `${SIGNUP_PATH}?next=${encodeURIComponent(safeNext)}` : SIGNUP_PATH}>
                  <strong>Sign up with Email OTP</strong>
                </Link>
              </span>
              <Link to="/" className="muted">← View public site</Link>
            </div>
            <div style={{ marginTop: 8, fontSize: '0.85rem' }}>
              <Link to="/jury/login"><strong>Jury Member Portal Sign In →</strong></Link>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
