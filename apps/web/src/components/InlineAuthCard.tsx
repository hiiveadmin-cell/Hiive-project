import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { AdminUser, UserRole } from '@hiive/shared';
import { useApp } from '../context/AppContext';
import { Ic } from './Icons';
import { apiFetch, hasApiBackend, setApiToken } from '../lib/api';
import { SIGNUP_PATH } from '../lib/authPaths';
import { supabase } from '../lib/supabase';

interface InlineAuthCardProps {
  roleHint: Extract<UserRole, 'participant' | 'mentor'>;
  nextPath: string;
}

export function InlineAuthCard({ roleHint, nextPath }: InlineAuthCardProps) {
  const { L, signInDemo, verifyCredentials } = useApp();

  const [step, setStep] = useState<'creds' | 'otp'>('creds');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [challengeId, setChallengeId] = useState('');
  const [localOtp, setLocalOtp] = useState('');
  const [pendingUserId, setPendingUserId] = useState('');
  const [resolvedEmail, setResolvedEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [showForgotNote, setShowForgotNote] = useState(false);

  const infoText =
    roleHint === 'mentor'
      ? L(
          'Registrations are saved to your HiiVE account so you can come back to them and track their status. Sign in, or create an account with your email.',
          'नोंदणी तुमच्या HiiVE खात्यात जतन केली जाते, ज्यामुळे तुम्ही परत येऊन स्थिती पाहू शकता. साइन इन करा किंवा तुमच्या ईमेलने नवीन खाते तयार करा.'
        )
      : L(
          'Registrations are saved to your HiiVE account so you can come back to them and track their status. Sign in, or create an account with the team lead’s email.',
          'नोंदणी तुमच्या HiiVE खात्यात जतन केली जाते, ज्यामुळे तुम्ही परत येऊन स्थिती पाहू शकता. साइन इन करा किंवा संघ प्रमुखाच्या ईमेलने खाते तयार करा.'
        );

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    setInfo('');
    setShowForgotNote(false);
    setLoading(true);

    try {
      if (hasApiBackend()) {
        const res = await apiFetch<
          | { token: string; user: AdminUser }
          | { challengeId: string; email: string; maskedMobile: string }
        >('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ identifier: email.trim(), password }),
        });
        if (!res.ok) {
          setErr(res.error);
          return;
        }
        if ('token' in res.data) {
          setApiToken(res.data.token);
          signInDemo(res.data.user.id, res.data.user);
          return;
        }
        setChallengeId(res.data.challengeId);
        setResolvedEmail(res.data.email);
        setInfo(`A 6-digit verification code has been sent to ${res.data.email}.`);
        setStep('otp');
        return;
      }

      if (supabase && email.includes('@')) {
        const { data, error: pwErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (pwErr) {
          setErr(pwErr.message);
          return;
        }
        const meta = data.user?.user_metadata as
          | { name?: string; user_id?: string; role?: AdminUser['role'] }
          | undefined;
        const cleanEmail = email.trim();
        const sbUser: AdminUser = {
          id: meta?.user_id || data.user?.id || cleanEmail.split('@')[0],
          name: meta?.name || cleanEmail.split('@')[0],
          email: cleanEmail,
          role: meta?.role || roleHint,
          hacks: meta?.role === 'admin' || meta?.role === 'superadmin' ? ['*'] : ['biodegradable-packaging'],
          active: true,
          last: new Date().toISOString(),
        };
        signInDemo(sbUser.id, sbUser);
        return;
      }

      const res = verifyCredentials(email, password);
      if (!res.ok) {
        setErr(res.error);
        return;
      }
      if (res.user.role === 'admin' || res.user.role === 'superadmin') {
        signInDemo(res.user.id, res.user);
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

  const handleVerifyOtp = async (e: React.FormEvent) => {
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
        return;
      }
      if (otp.trim() !== localOtp) {
        setErr('Incorrect 6-digit verification code.');
        return;
      }
      signInDemo(pendingUserId);
    } finally {
      setLoading(false);
    }
  };

  const signupHref = `${SIGNUP_PATH}?role=${roleHint}&next=${encodeURIComponent(nextPath)}`;

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>{L('Sign in to continue', 'पुढे जाण्यासाठी साइन इन करा')}</h2>

      <div className="notice">
        <Ic name="info" size={18} />
        <span>{infoText}</span>
      </div>

      {err && (
        <div className="adm-banner err" role="alert" style={{ marginBottom: 14 }}>
          {err}
        </div>
      )}
      {info && !err && (
        <div className="adm-banner warn" style={{ marginBottom: 14 }}>
          {info}
        </div>
      )}
      {showForgotNote && (
        <div className="adm-banner warn" style={{ marginBottom: 14 }}>
          <span>
            {L(
              'To reset your password, contact HiiVE support via the Help or Grievance page, or create a new account if you have not signed up yet.',
              'पासवर्ड रीसेट करण्यासाठी मदत किंवा तक्रार पृष्ठाद्वारे HiiVE सहाय्याशी संपर्क साधा, किंवा अद्याप खाते नसल्यास नवीन खाते तयार करा.'
            )}
          </span>
        </div>
      )}

      {step === 'creds' ? (
        <form onSubmit={handleSignIn}>
          <div className="fgrid">
            <div className="fld">
              <label>{L('Email', 'ईमेल')}</label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="fld">
              <label>{L('Password', 'पासवर्ड')}</label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, marginTop: 22 }}>
            <button type="submit" className="btn btn-navy" disabled={loading}>
              {loading ? L('Signing in...', 'साइन इन होत आहे...') : L('Sign in', 'साइन इन')}
            </button>
            <Link className="linkbtn" to={signupHref}>
              {L('New here? Create an account', 'नवीन आहात? खाते तयार करा')}
            </Link>
            <button
              type="button"
              className="linkbtn"
              onClick={() => setShowForgotNote((v) => !v)}
            >
              {L('Forgot password?', 'पासवर्ड विसरलात?')}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp}>
          <div className="fgrid">
            <div className="fld full">
              <label>
                {L(`6-digit verification code sent to ${resolvedEmail}`, `${resolvedEmail} वर पाठवलेला ६-अंकी पडताळणी कोड`)}
              </label>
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
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 22 }}>
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => {
                setStep('creds');
                setOtp('');
                setErr('');
                setInfo('');
              }}
            >
              {L('Back', 'मागे')}
            </button>
            <button type="submit" className="btn btn-navy" disabled={loading}>
              {loading ? L('Verifying...', 'पडताळणी होत आहे...') : L('Verify & Sign in', 'पडताळणी करा व साइन इन')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
