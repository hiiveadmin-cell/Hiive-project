import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ADM_IDLE_MS,
  ADM_PASS,
  createSeedState,
  ROLES,
  type AdminState,
  type AdminUser,
  type FontSize,
  type Lang,
} from '@hiive/shared';
import { apiFetch, getApiToken, hasApiBackend, setApiToken } from '../lib/api';
import { stripHardcodedSampleMentors } from '../lib/adminSeedSanitizer';
import { SingleFlightRunner, areAdminStatesEqual } from '../lib/stateSync';
import {
  UNAUTHORIZED_EVENT,
  isClientSessionMissingApiToken,
} from '../lib/sessionGuard';

const STORE_KEY = 'hiive-admin-v1';
const SES_KEY = 'hiive-admin-session';

interface AppContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  fs: FontSize;
  setFs: (f: FontSize) => void;
  hc: boolean;
  setHc: (v: boolean) => void;
  L: (en: string, mr: string) => string;
  adm: AdminState;
  updateAdm: (fn: (draft: AdminState) => AdminState) => void;
  logAudit: (act: string, det?: string, actorOverride?: string) => void;
  user: AdminUser | null;
  expired: boolean;
  signInDemo: (uid: string, userOverride?: AdminUser) => void;
  signOut: () => void;
  resetDemo: () => void;
  refreshAdminState: () => Promise<void>;
  verifyCredentials: (email: string, password: string) => { ok: true; user: AdminUser; otp: string; maskedMob: string } | { ok: false; error: string };
}

const AppContext = createContext<AppContextValue | null>(null);

function loadAdm(): AdminState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AdminState;
      if (parsed && parsed.v === 8) return stripHardcodedSampleMentors(parsed);
    }
  } catch {
    // ignore storage errors
  }
  const seeded = createSeedState();
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
  } catch {
    // ignore
  }
  return seeded;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem('hiive-lang') === 'mr' ? 'mr' : 'en'));
  const [fs, setFsState] = useState<FontSize>(() => {
    const v = localStorage.getItem('hiive-fs');
    return v === 'sm' || v === 'lg' ? v : 'md';
  });
  const [hc, setHcState] = useState<boolean>(() => localStorage.getItem('hiive-hc') === '1');
  const [adm, setAdm] = useState<AdminState>(loadAdm);
  const [sessionUid, setSessionUid] = useState<string | null>(() => {
    try {
      const s = sessionStorage.getItem(SES_KEY);
      if (!s) return null;
      const parsed = JSON.parse(s) as { uid: string; exp: number };
      if (Date.now() > parsed.exp) {
        sessionStorage.removeItem(SES_KEY);
        return null;
      }
      return parsed.uid;
    } catch {
      return null;
    }
  });
  const [expired, setExpired] = useState(false);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('hiive-lang', l);
  };
  const setFs = (f: FontSize) => {
    setFsState(f);
    localStorage.setItem('hiive-fs', f);
  };
  const setHc = (v: boolean) => {
    setHcState(v);
    localStorage.setItem('hiive-hc', v ? '1' : '0');
  };

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang === 'mr' ? 'mr' : 'en';
    root.dataset.fs = fs;
    root.dataset.contrast = hc ? 'high' : '';
  }, [lang, fs, hc]);

  const user = useMemo(
    () => (sessionUid ? adm.users.find((u) => u.id === sessionUid && u.active) || null : null),
    [adm.users, sessionUid]
  );
  const refreshRunnerRef = useRef(new SingleFlightRunner());

  const updateAdm = useCallback((fn: (draft: AdminState) => AdminState) => {
    setAdm((prev) => {
      const next = fn(structuredClone(prev));
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const logAudit = useCallback(
    (act: string, det = '', actorOverride?: string) => {
      updateAdm((d) => {
        d.audit.unshift({
          at: new Date().toISOString(),
          by: actorOverride || sessionUid || 'public',
          act,
          det,
        });
        if (d.audit.length > 5000) d.audit.length = 5000;
        return d;
      });
    },
    [sessionUid, updateAdm]
  );

  const clearInvalidSession = useCallback(() => {
    refreshRunnerRef.current.reset();
    setSessionUid(null);
    setApiToken(null);
    setExpired(true);
    try {
      sessionStorage.removeItem(SES_KEY);
    } catch {
      return;
    }
  }, []);

  const refreshAdminState = useCallback(async () => {
    if (!hasApiBackend()) return;
    const tokenAtStart = getApiToken();
    if (!tokenAtStart) {
      clearInvalidSession();
      return;
    }
    return refreshRunnerRef.current.run(async () => {
      const res = await apiFetch<Partial<AdminState> & { state?: AdminState }>('/admin/state');
      if (getApiToken() !== tokenAtStart) return;
      if (!res.ok) {
        if (res.status === 401) {
          clearInvalidSession();
        }
        return;
      }
      const nextState = res.data.state ?? res.data;
      if (!Array.isArray(nextState.apps)) return;
      setAdm((prev) => {
        const merged: AdminState = stripHardcodedSampleMentors({
          ...prev,
          ...nextState,
          v: nextState.v ?? prev.v ?? 8,
        });
        if (areAdminStatesEqual(prev, merged)) {
          return prev;
        }
        try {
          localStorage.setItem(STORE_KEY, JSON.stringify(merged));
        } catch {
          return merged;
        }
        return merged;
      });
    });
  }, [clearInvalidSession]);

  useEffect(() => {
    const onUnauthorized = () => clearInvalidSession();
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [clearInvalidSession]);

  useEffect(() => {
    if (!sessionUid || !hasApiBackend()) return;
    if (isClientSessionMissingApiToken(sessionUid, hasApiBackend(), getApiToken())) {
      clearInvalidSession();
      return;
    }
    void refreshAdminState();
  }, [sessionUid, refreshAdminState, clearInvalidSession]);

  const touch = useCallback(() => {
    if (!sessionUid) return;
    try {
      sessionStorage.setItem(SES_KEY, JSON.stringify({ uid: sessionUid, exp: Date.now() + ADM_IDLE_MS }));
    } catch {
      // ignore
    }
  }, [sessionUid]);

  useEffect(() => {
    if (!sessionUid) return;
    const onAct = () => touch();
    window.addEventListener('click', onAct, { passive: true });
    window.addEventListener('keydown', onAct, { passive: true });
    const timer = setInterval(() => {
      try {
        const s = sessionStorage.getItem(SES_KEY);
        if (s) {
          const parsed = JSON.parse(s) as { uid: string; exp: number };
          if (Date.now() > parsed.exp) {
            sessionStorage.removeItem(SES_KEY);
            setSessionUid(null);
            setExpired(true);
          }
        }
      } catch {
        // ignore
      }
    }, 30000);
    return () => {
      window.removeEventListener('click', onAct);
      window.removeEventListener('keydown', onAct);
      clearInterval(timer);
    };
  }, [sessionUid, touch]);

  const verifyCredentials = (identifier: string, password: string) => {
    const clean = identifier.trim().toLowerCase();
    const u = adm.users.find((x) => x.email.toLowerCase() === clean || x.id.toLowerCase() === clean);
    if (!u || password !== ADM_PASS) {
      return { ok: false as const, error: 'The email/User ID or password is not correct.' };
    }
    if (!u.active) {
      return { ok: false as const, error: 'This account has been deactivated. Contact the HiiVE super admin.' };
    }
    const otp = String(100000 + Math.floor(Math.random() * 900000));
    const mob = '98' + String(10000000 + ((u.id.charCodeAt(1) * 7919) % 89999999));
    return { ok: true as const, user: u, otp, maskedMob: '••••••' + mob.slice(-4) };
  };

  const signInDemo = (uid: string, userOverride?: AdminUser) => {
    setExpired(false);
    setSessionUid(uid);
    try {
      sessionStorage.setItem(SES_KEY, JSON.stringify({ uid, exp: Date.now() + ADM_IDLE_MS }));
    } catch {
      // ignore
    }
    updateAdm((d) => {
      let u = d.users.find((x) => x.id === uid);
      if (!u && userOverride) {
        d.users.push(userOverride);
        u = userOverride;
      } else if (u && userOverride) {
        Object.assign(u, userOverride);
      }
      if (u) {
        u.last = new Date().toISOString();
        d.audit.unshift({ at: new Date().toISOString(), by: u.id, act: 'Signed in', det: ROLES[u.role] });
      }
      return d;
    });
  };

  const signOut = () => {
    refreshRunnerRef.current.reset();
    if (sessionUid) logAudit('Signed out');
    setSessionUid(null);
    setApiToken(null);
    try {
      sessionStorage.removeItem(SES_KEY);
    } catch {
      // ignore
    }
  };

  const resetDemo = () => {
    const fresh = createSeedState();
    if (sessionUid) {
      fresh.audit.unshift({ at: new Date().toISOString(), by: sessionUid, act: 'Reset demo data', det: 'All scores, decisions and results cleared' });
    }
    setAdm(fresh);
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  const L = useCallback((en: string, mr: string) => (lang === 'mr' ? mr : en), [lang]);

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        fs,
        setFs,
        hc,
        setHc,
        L,
        adm,
        updateAdm,
        logAudit,
        user,
        expired,
        signInDemo,
        signOut,
        resetDemo,
        refreshAdminState,
        verifyCredentials,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
