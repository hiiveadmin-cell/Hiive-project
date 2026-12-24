import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { normalizeLegacyHashPath } from '../lib/authPaths';

export function LegacyHashRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    const redirectIfHashRoute = () => {
      const target = normalizeLegacyHashPath(window.location.hash);
      if (target) {
        navigate(target, { replace: true });
      }
    };
    redirectIfHashRoute();
    window.addEventListener('hashchange', redirectIfHashRoute);
    return () => window.removeEventListener('hashchange', redirectIfHashRoute);
  }, [navigate]);

  return null;
}
