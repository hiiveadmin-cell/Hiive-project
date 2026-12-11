import { useState } from 'react';
import { CAN, ROLES, UserRole, hackShort } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { PageTransition } from '../../components/MotionPrimitives';

export function TeamAccessPage() {
  const { user, adm, updateAdm, logAudit, resetDemo } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('jury');

  if (!user) return null;

  const toggleActive = (id: string) => {
    updateAdm((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === id ? { ...u, active: !u.active } : u)),
    }));
    const target = adm.users.find((u) => u.id === id);
    logAudit(target?.active ? 'Deactivated user' : 'Activated user', target?.email || id);
  };

  const addMember = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `u${Date.now()}`;
    updateAdm((prev) => ({
      ...prev,
      users: [
        ...prev.users,
        { id, name, email, role, hacks: ['*'], active: true },
      ],
    }));
    logAudit('Added team member', `${name} (${ROLES[role]})`);
    setName('');
    setEmail('');
  };

  return (
    <AdminShell title="Team & access">
      <PageTransition keyId="adm-team">
        <div className="adm-cards">
          <div className="adm-panel">
            <div className="adm-hcard-top">
              <h3>Console Users ({adm.users.length})</h3>
              <button type="button" className="btn btn-s btn-sm" onClick={resetDemo}>
                Reset Demo Data
              </button>
            </div>
            <div className="adm-table-wrap" style={{ marginTop: 12 }}>
              <table className="adm-table">
                <thead>
                  <tr><th>Name</th><th>Role</th><th>Scope</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {adm.users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.name}</strong>
                        <div className="muted" style={{ fontSize: 12 }}>{u.email}</div>
                      </td>
                      <td>{ROLES[u.role]}</td>
                      <td>{u.hacks.includes('*') ? 'All' : u.hacks.map(hackShort).join(', ')}</td>
                      <td><span className={`pill ${u.active ? 'open' : 'bad'}`}>{u.active ? 'Active' : 'Disabled'}</span></td>
                      <td>
                        {u.id !== user.id && (
                          <button type="button" className="btn btn-s btn-sm" onClick={() => toggleActive(u.id)}>
                            {u.active ? 'Disable' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="adm-panel">
            <h3>Invite Console Member</h3>
            <form onSubmit={addMember} style={{ marginTop: 12 }}>
              <div className="f-fld">
                <label>Full Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="f-fld">
                <label>Email *</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div className="f-fld">
                <label>Role</label>
                <select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                  {Object.entries(ROLES).map(([k, lbl]) => (
                    <option key={k} value={k}>{lbl}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn btn-p btn-sm">Add User</button>
            </form>

            <h3 style={{ marginTop: 22 }}>RBAC Permissions Matrix</h3>
            <div className="adm-table-wrap" style={{ marginTop: 8 }}>
              <table className="adm-table">
                <thead><tr><th>Permission</th><th>Allowed Roles</th></tr></thead>
                <tbody>
                  {Object.entries(CAN).map(([perm, roles]) => (
                    <tr key={perm}>
                      <td><code>{perm}</code></td>
                      <td>{roles.map((r) => ROLES[r]).join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
