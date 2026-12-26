import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import type { AdminUser, UserRole } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { HiiveMark, Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { apiFetch, hasApiBackend, setApiToken } from '../../lib/api';
import { LOGIN_PATH } from '../../lib/authPaths';
import { resolvePostAuthPath } from '../../lib/portalRoutes';
import { supabase } from '../../lib/supabase';

const SIGNUP_ROLES: Array<{ value: UserRole; label: string }> = [
  { value: 'participant', label: 'Team Member' },
  { value: 'mentor', label: 'Mentor' },
  { value: 'jury', label: 'Jury Member' },
  { value: 'partner', label: 'Partner' },
];
const PARTNER_CATEGORIES = ['Universities', 'Industry', 'Community', 'Government'] as const;

export function AdminSignupPage({ defaultRole }: { defaultRole?: UserRole }) {
  const { adm, signInDemo, updateAdm } = useApp();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const rawRole = (sp.get('role') as UserRole | null) || defaultRole || null;
  const initialRole: UserRole =
    rawRole && SIGNUP_ROLES.some((r) => r.value === rawRole) ? rawRole : 'participant';
  const rawNext = sp.get('next');
  const safeNext = rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : null;
  const postSignupPath = (targetUser: AdminUser) =>
    resolvePostAuthPath(targetUser, safeNext, adm.mentors, adm.juryMembers || []);

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [role, setRole] = useState<UserRole>(initialRole);
  const [partnerCategory, setPartnerCategory] = useState<(typeof PARTNER_CATEGORIES)[number]>('Universities');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [otp, setOtp] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [localOtp, setLocalOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  const submitSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setInfo('');

    const cleanEmail = email.trim().toLowerCase();
    if (password.length < 8) {
      setErr('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErr('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      if (hasApiBackend()) {
        const res = await apiFetch<{ challengeId: string; email: string; emailSent: boolean }>('/auth/signup', {
          method: 'POST',
          body: JSON.stringify({
            name: name.trim(),
            email: cleanEmail,
            password,
            role,
            ...(role === 'partner' ? { partnerCategory } : {}),
          }),
        });
        if (!res.ok) {
          setErr(res.error);
          return;
        }
        setChallengeId(res.data.challengeId);
        setInfo(`A 6-digit OTP has been sent to ${cleanEmail}.`);
        setStep('otp');
        return;
      }

      if (supabase) {
        const { error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { name: name.trim(), role, ...(role === 'partner' ? { partnerCategory } : {}) },
          },
        });
        if (error) {
          setErr(error.message);
          return;
        }
        setInfo(`A 6-digit verification OTP has been sent to ${cleanEmail}.`);
        setStep('otp');
        return;
      }

      const existingLocalUser = adm.users.find((u) => u.email.toLowerCase() === cleanEmail);
      const isPartnerPreadded =
        existingLocalUser &&
        !existingLocalUser.last &&
        Boolean(existingLocalUser.mentorId || existingLocalUser.juryId);
      if (existingLocalUser && !isPartnerPreadded) {
        setErr('An account with this email already exists.');
        return;
      }

      const generated = String(100000 + Math.floor(Math.random() * 900000));
      setLocalOtp(generated);
      setInfo(`Verification OTP generated for ${cleanEmail}: ${generated}`);
      setStep('otp');
    } finally {
      setLoading(false);
    }
  };

  const verifySignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setLoading(true);

    const cleanEmail = email.trim().toLowerCase();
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
        nav(postSignupPath(res.data.user));
        return;
      }

      if (supabase && !localOtp) {
        const { data, error } = await supabase.auth.verifyOtp({
          email: cleanEmail,
          token: otp.trim(),
          type: 'signup',
        });
        if (error) {
          setErr(error.message);
          return;
        }
        const newUser: AdminUser = {
          id: data.user?.id || cleanEmail.split('@')[0],
          name: name.trim(),
          email: cleanEmail,
          role,
          ...(role === 'partner' ? { partnerCategory } : {}),
          hacks: role === 'superadmin' || role === 'admin' ? ['*'] : ['biodegradable-packaging'],
          active: true,
          last: new Date().toISOString(),
        };
        signInDemo(newUser.id, newUser);
        nav(postSignupPath(newUser));
        return;
      }

      if (otp.trim() !== localOtp) {
        setErr('Incorrect 6-digit OTP code.');
        return;
      }

      const matchedMentor = adm.mentors.find((m) => m.email.trim().toLowerCase() === cleanEmail);
      const matchedJury = (adm.juryMembers || []).find(
        (j) => j.email.trim().toLowerCase() === cleanEmail
      );
      const existingLocalUser = adm.users.find((u) => u.email.toLowerCase() === cleanEmail);
      const uid =
        existingLocalUser?.id ||
        cleanEmail.split('@')[0].replace(/[^a-z0-9._-]/gi, '').slice(0, 24) ||
        'user';
      const defaultHacks =
        role === 'superadmin' || role === 'admin'
          ? ['*']
          : matchedMentor?.hacks.length
            ? [...matchedMentor.hacks]
            : matchedJury?.hacks.length
              ? [...matchedJury.hacks]
              : existingLocalUser?.hacks.length
                ? [...existingLocalUser.hacks]
                : ['biodegradable-packaging'];
      const newUser: AdminUser = {
        id: uid,
        name: name.trim(),
        email: cleanEmail,
        role,
        ...(role === 'partner' ? { partnerCategory } : {}),
        ...(matchedMentor || existingLocalUser?.mentorId
          ? { mentorId: matchedMentor?.id || existingLocalUser?.mentorId }
          : {}),
        ...(matchedJury || existingLocalUser?.juryId
          ? { juryId: matchedJury?.id || existingLocalUser?.juryId }
          : {}),
        hacks: defaultHacks,
        active: true,
        last: new Date().toISOString(),
      };
      updateAdm((d) => {
        const idx = d.users.findIndex((u) => u.email.toLowerCase() === cleanEmail);
        if (idx >= 0) {
          d.users[idx] = newUser;
        } else {
          d.users.push(newUser);
        }
        return d;
      });
      signInDemo(newUser.id, newUser);
      nav(postSignupPath(newUser));
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageTransition keyId="adm-signup">
      <div className="adm-login-wrap">
        <div className="adm-login-card">
          <div className="adm-login-hd">
            <HiiveMark />
            <span className="pill soon">Create Account</span>
          </div>

          {err && <div className="adm-alert err">{err}</div>}
          {info && !err && <div className="adm-alert ok">{info}</div>}

          {step === 'form' ? (
            <form onSubmit={submitSignup}>
              <h1>Sign up for HiiVE</h1>
              <p className="muted">
                Choose your role and register with your email. We will send a 6-digit OTP to verify your account.
              </p>

              <div className="f-fld">
                <label>Sign up as</label>
                <select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                  {SIGNUP_ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              {role === 'partner' && (
                <div className="f-fld">
                  <label>Category</label>
                  <select
                    required
                    value={partnerCategory}
                    onChange={(e) => setPartnerCategory(e.target.value as (typeof PARTNER_CATEGORIES)[number])}
                  >
                    {PARTNER_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="f-fld">
                <label>Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="Dr. / Mr. / Ms. Full Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="f-fld">
                <label>Email</label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@organization.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="f-fld">
                <label>Password (min 8 characters)</label>
                <div className="pw-wrap">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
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

              <div className="f-fld">
                <label>Confirm Password</label>
                <div className="pw-wrap">
                  <input
                    type={showConfirmPass ? 'text' : 'password'}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="pw-eye"
                    onClick={() => setShowConfirmPass((v) => !v)}
                    aria-label={showConfirmPass ? 'Hide confirm password' : 'Show confirm password'}
                  >
                    <Ic name={showConfirmPass ? 'eyeOff' : 'eye'} size={17} />
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-p" style={{ width: '100%' }} disabled={loading}>
                {loading ? 'Sending OTP...' : 'Send Verification OTP'} <Ic name="arrow" size={15} />
              </button>
            </form>
          ) : (
            <form onSubmit={verifySignupOtp}>
              <h1>Verify Email OTP</h1>
              <p className="muted">
                Enter the 6-digit code sent to <strong>{email}</strong>.
              </p>

              <div className="f-fld">
                <label>6-digit OTP</label>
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
                  {loading ? 'Verifying...' : 'Verify & Create Account'}
                </button>
                <button
                  type="button"
                  className="btn btn-s"
                  onClick={() => {
                    setStep('form');
                    setOtp('');
                    setErr('');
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
                Already have an account?{' '}
                <Link
                  to={
                    role === 'jury'
                      ? safeNext
                        ? `/jury/login?next=${encodeURIComponent(safeNext)}`
                        : '/jury/login'
                      : safeNext
                        ? `${LOGIN_PATH}?next=${encodeURIComponent(safeNext)}`
                        : LOGIN_PATH
                  }
                >
                  <strong>Sign in</strong>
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