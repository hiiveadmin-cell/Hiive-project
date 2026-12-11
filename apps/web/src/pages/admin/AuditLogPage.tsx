import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';

export function AuditLogPage() {
  const { adm, logAudit } = useApp();
  const [q, setQ] = useState('');

  const rows = adm.audit.filter((e) => {
    if (!q.trim()) return true;
    const s = q.toLowerCase();
    return (
      e.by.toLowerCase().includes(s) ||
      e.act.toLowerCase().includes(s) ||
      e.det.toLowerCase().includes(s)
    );
  });

  const exportCsv = () => {
    const hdr = ['Timestamp', 'Actor', 'Action', 'Details'];
    const csv = [
      hdr.join(','),
      ...rows.map((e) =>
        [e.at, e.by, e.act, e.det].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'hiive-audit-log.csv';
    link.click();
    logAudit('Exported audit log CSV', `${rows.length} entries`);
  };

  return (
    <AdminShell title="Audit log">
      <PageTransition keyId="adm-audit">
        <div className="adm-toolbar">
          <input
            type="search"
            placeholder="Filter by actor, action, ref..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ maxWidth: 340 }}
          />
          <button type="button" className="btn btn-s btn-sm" onClick={exportCsv}>
            <Ic name="download" size={14} /> Export CSV
          </button>
        </div>

        <div className="adm-panel">
          <div className="adm-table-wrap">
            <table className="adm-table">
              <thead>
                <tr><th>When</th><th>Actor</th><th>Action</th><th>Details</th></tr>
              </thead>
              <tbody>
                {rows.map((e, i) => (
                  <tr key={i}>
                    <td className="muted">{e.at}</td>
                    <td><strong>{e.by}</strong></td>
                    <td>{e.act}</td>
                    <td>{e.det}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </PageTransition>
    </AdminShell>
  );
}
