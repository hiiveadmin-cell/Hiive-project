import { Link, Navigate } from 'react-router-dom';
import type { UserRole } from '@hiive/shared';
import { useApp } from '../context/AppContext';

export const homeFor = (role: UserRole) =>
  role === 'admin' || role === 'superadmin' ? '/admin/dashboard' : `/${role}/dashboard`;

export function RequireRole({ allow, children }: { allow: UserRole[]; children: React.ReactNode }) {
  const { user } = useApp();

  if (!user) return <Navigate to="/admin/login" replace />;

  if (!allow.includes(user.role)) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <h2>403: Not accessible</h2>
        <p>You do not have permission to view this page.</p>
<Link to={homeFor(user.role)}>Go to your dashboard</Link>
      </div>
    );
  }

  return <>{children}</>;
}

export function RoleHome() {
  const { user } = useApp();
  return <Navigate to={user ? homeFor(user.role) : '/admin/login'} replace />;
}