import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { HiiveMark, Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend, setApiToken } from '../../lib/api';
import { supabase } from '../../lib/supabase';
import type { AdminUser } from '@hiive/shared';

export function AdminLoginPage() {
  const { user, signInDemo, verifyCredentials, expired, L } = useApp();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const rawNext = sp.get('next');
  const safeNext = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : null;
  const postLoginPath = (role?: AdminUser['role']) =>
    safeNext || (role === 'participant' ? '/hackathons/biodegradable-packaging/register' : '/admin/dashboard');

  const [step, setStep] = useState<'creds' | 'otp'>('creds');
  const [identifier, setIdentifier] = useState('');
  const [pass, setPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [otp, setOtp] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [localOtp, setLocalOtp] = useState('');
  const [pendingUserId, setPendingUserId] = useState('');
  const [resolvedEmail, setResolvedEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [failCount, setFailCount] = useState(0);
  const [otpFailCount, setOtpFailCount] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);

  const isLocked = Date.now() < lockUntil;

  if (user) {
    return <Navigate to={postLoginPath(user.role)} replace />;
  }

  const submitCreds = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setInfo('');

    if (Date.now() < lockUntil) {
      const secs = Math.ceil((lockUntil - Date.now()) / 1000);
      setErr(`Sign-in locked. Try again in ${secs} seconds.`);
      return;
    }

    setLoading(true);
    try {
      if (hasApiBackend()) {
        const res = await apiFetch<
          | { token: string; user: AdminUser }
          | { challengeId: string; email: string; maskedMobile: string }
        >('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier: identifier.trim(), password: pass }),
        });
        if (!res.ok) {
          setErr(res.error);
          return;
        }
        if ('token' in res.data) {
          setApiToken(res.data.token);
          signInDemo(res.data.user.id, res.data.user);
          nav(postLoginPath(res.data.user.role));
          return;
        }
        setChallengeId(res.data.challengeId);
        setResolvedEmail(res.data.email);
        setInfo(`A 6-digit verification code has been sent to ${res.data.email}.`);
        setStep('otp');
        return;
      }

      if (supabase && identifier.includes('@')) {
        const { data, error: pwErr } = await supabase.auth.signInWithPassword({
          email: identifier.trim(),
          password: pass,
        });
        if (pwErr) {
          const nextFails = failCount + 1;
          setFailCount(nextFails >= 5 ? 0 : nextFails);
          if (nextFails >= 5) {
            setLockUntil(Date.now() + 60 * 1000);
            setErr('5 wrong passwords. Sign-in is locked for 60 seconds.');
          } else {
            setErr(pwErr.message);
          }
          return;
        }
        const meta = data.user?.user_metadata as { name?: string; user_id?: string; role?: AdminUser['role'] } | undefined;
        if (meta?.role === 'admin' || meta?.role === 'superadmin') {
          const cleanEmail = identifier.trim();
          const sbUser: AdminUser = {
            id: meta.user_id || data.user?.id || cleanEmail.split('@')[0],
            name: meta.name || cleanEmail.split('@')[0],
            email: cleanEmail,
            role: meta.role,
            hacks: ['*'],
            active: true,
            last: new Date().toISOString(),
          };
          signInDemo(sbUser.id, sbUser);
          nav(postLoginPath(sbUser.role));
          return;
        }
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email: identifier.trim(),
          options: { shouldCreateUser: false },
        });
        if (otpErr) {
          setErr(otpErr.message);
          return;
        }
        setResolvedEmail(identifier.trim());
        setInfo(`A 6-digit verification code has been sent to ${identifier.trim()}.`);
        setStep('otp');
        return;
      }

      const res = verifyCredentials(identifier, pass);
      if (!res.ok) {
        const nextFails = failCount + 1;
        setFailCount(nextFails >= 5 ? 0 : nextFails);
        if (nextFails >= 5) {
          setLockUntil(Date.now() + 60 * 1000);
          setErr('5 wrong passwords. Sign-in is locked for 60 seconds.');
        } else {
          setErr(res.error);
        }
        return;
      }
      setFailCount(0);
      if (res.user.role === 'admin' || res.user.role === 'superadmin') {
        signInDemo(res.user.id, res.user);
        nav(postLoginPath(res.user.role));
        return;
      }
      setLocalOtp(res.otp);
      setPendingUserId(res.user.id);
      setResolvedEmail(res.user.email);
      setInfo(`Enter the 6-digit verification code for ${res.user.email}.`);
      setStep('otp');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setLoading(true);

    try {
      if (hasApiBackend() && challengeId) {
        const res = await apiFetch<{ token: string; user: AdminUser }>('/auth/verify-otp', {
          method: 'POST',
          body: JSON.stringify({ challengeId, otp: otp.trim() }),
        });
        if (!res.ok) {
          setErr(res.error);
          return;
        }
        setApiToken(res.data.token);
        signInDemo(res.data.user.id, res.data.user);
        nav(postLoginPath(res.data.user.role));
        return;
      }

      if (supabase && resolvedEmail && !localOtp) {
        const { data, error } = await supabase.auth.verifyOtp({
          email: resolvedEmail,
          token: otp.trim(),
          type: 'email',
        });
        if (error) {
          const next = otpFailCount + 1;
          setOtpFailCount(next >= 3 ? 0 : next);
          if (next >= 3) {
            setLockUntil(Date.now() + 60 * 1000);
            setStep('creds');
            setErr('3 wrong codes. Sign-in is locked for 60 seconds.');
          } else {
            setErr(error.message);
          }
          return;
        }
        const meta = data.user?.user_metadata as { name?: string; user_id?: string; role?: AdminUser['role'] } | undefined;
        const sbUser: AdminUser = {
          id: meta?.user_id || data.user?.id || resolvedEmail.split('@')[0],
          name: meta?.name || resolvedEmail.split('@')[0],
          email: resolvedEmail,
          role: meta?.role || 'admin',
          hacks: ['biodegradable-packaging'],
          active: true,
          last: new Date().toISOString(),
        };
        signInDemo(sbUser.id, sbUser);
        nav(postLoginPath(sbUser.role));
        return;
      }

      if (otp.trim() !== localOtp) {
        const next = otpFailCount + 1;
        setOtpFailCount(next >= 3 ? 0 : next);
        if (next >= 3) {
          setLockUntil(Date.now() + 60 * 1000);
          setStep('creds');
          setErr('3 wrong codes. Sign-in is locked for 60 seconds.');
        } else {
          setErr(`Incorrect 6-digit verification code. ${3 - next} attempt(s) left.`);
        }
        return;
      }
      signInDemo(pendingUserId);
      nav(postLoginPath());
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
              Signed-in sessions end after 30 minutes without activity. Please sign in again.
            </div>
          )}

          {err && <div className="adm-alert err">{err}</div>}
          {info && !err && <div className="adm-alert ok">{info}</div>}

          {step === 'creds' ? (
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
          ) : (
            <form onSubmit={verifyOtp}>
              <h1>Enter 6-digit code</h1>
              <p className="muted">
                Enter the 6-digit one-time verification code sent to <strong>{resolvedEmail}</strong>.
              </p>
              <div className="f-fld">
                <label>6-digit code</label>
                <input
                  maxLength={6}
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  required
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                />
              </div>
              <div className="hcard-act">
                <button type="submit" className="btn btn-p" disabled={loading}>
                  {loading ? 'Verifying...' : 'Verify & Sign In'}
                </button>
                <button
                  type="button"
                  className="btn btn-s"
                  onClick={() => {
                    setStep('creds');
                    setOtp('');
                    setErr('');
                    setInfo('');
                  }}
                >
                  Back
                </button>
              </div>
            </form>
          )}

          <div className="demo-drawer" style={{ marginTop: 18 }}>
            <div className="demo-hd">
              <span>
                New team member?{' '}
                <Link to={safeNext ? `/admin/signup?next=${encodeURIComponent(safeNext)}` : '/admin/signup'}>
                  <strong>Sign up with Email OTP</strong>
                </Link>
              </span>
              <Link to="/" className="muted">← View public site</Link>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
