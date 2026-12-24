import { Link, useLocation } from 'react-router-dom';
import { ROLES } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { HiiveMark, Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { LOGIN_PATH } from '../../lib/authPaths';
import { getDefaultPortalRoute } from '../../lib/portalRoutes';
import { isJuryAccountVerified, isMentorAccountVerified } from '../../lib/portalSidebars';
import '../../styles/unauthorizedPage.css';

interface UnauthorizedPathPageProps {
  requestedPath?: string;
}

export function UnauthorizedPathPage({ requestedPath }: UnauthorizedPathPageProps) {
  const { user, adm } = useApp();
  const loc = useLocation();
  const pathLabel = requestedPath || loc.pathname;
  const loginNext = encodeURIComponent(`${loc.pathname}${loc.search}`);
  const isMentorVerified = isMentorAccountVerified(user, adm.mentors);
  const isJuryVerified = isJuryAccountVerified(user, adm.juryMembers || []);
  const loginBase = loc.pathname.startsWith('/jury') ? '/jury/login' : LOGIN_PATH;
  const dashboardPath = user
    ? getDefaultPortalRoute(user, isMentorVerified, isJuryVerified)
    : loginBase;

  return (
    <PageTransition keyId="unauthorized-path">
      <div className="unauth-wrap">
        <div className="unauth-card" role="alert">
          <div className="unauth-head">
            <HiiveMark />
            <span className="pill bad">
              {user ? `${ROLES[user.role]} · Access restricted` : 'Unauthorized path'}
            </span>
          </div>

          <div className="unauth-icon">
            <Ic name="lock" size={24} />
          </div>

          <h1>You are on the wrong path</h1>

          <p className="unauth-copy">
            {user ? (
              user.role === 'mentor' && !isMentorVerified ? (
                <>
                  Signed in as <strong>{user.name}</strong> ({ROLES[user.role]}). You cannot access{' '}
                  this route until your mentor profile is verified.
                </>
              ) : user.role === 'jury' && !isJuryVerified ? (
                <>
                  Signed in as <strong>{user.name}</strong> ({ROLES[user.role]}). You cannot access{' '}
                  this route until your jury application is verified.
                </>
              ) : (
                <>
                  Signed in as <strong>{user.name}</strong> ({ROLES[user.role]}). Your account is
                  not authorized to open this route.
                </>
              )
            ) : (
              <>
                This route requires an authorized account. Please login to continue to your
                dashboard.
              </>
            )}
          </p>

          <div>
            <span className="unauth-path">{pathLabel}</span>
          </div>

          <div className="unauth-actions">
            {user ? (
              <Link to={dashboardPath} className="btn btn-navy">
                <Ic name="home" size={16} /> Go to Dashboard
              </Link>
            ) : (
              <Link to={`${loginBase}?next=${loginNext}`} className="btn btn-p">
                <Ic name="shield" size={16} /> Login
              </Link>
            )}
            <Link to="/" className="btn btn-s">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
