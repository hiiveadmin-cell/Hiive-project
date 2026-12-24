import { useEffect, useState } from 'react';
import { apiFetch, hasApiBackend } from '../lib/api';
import { useApp } from '../context/AppContext';
import { Ic } from './Icons';

interface UploadLogItem {
  id: string;
  at: string;
  actorId: string;
  actorEmail: string;
  bucket: string;
  storagePath: string;
  fileName: string;
  sizeMb: number;
  entityType: string;
  entityRef: string;
  fieldName: string;
  status: string;
  errorMessage?: string;
}

export function UploadLogsSection({ query }: { query: string }) {
  const { adm } = useApp();
  const [logs, setLogs] = useState<UploadLogItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!hasApiBackend()) {
        const localRows: UploadLogItem[] = adm.audit
          .filter((a) => a.act.toLowerCase().includes('file') || a.act.toLowerCase().includes('upload'))
          .map((a, idx) => ({
            id: `loc-${idx}`,
            at: a.at,
            actorId: a.by,
            actorEmail: '',
            bucket: a.det.startsWith('mentor:') ? 'mentor' : 'submissions',
            storagePath: a.det,
            fileName: a.det.split('/').pop() || a.det,
            sizeMb: 0,
            entityType: a.det.startsWith('mentor:') ? 'mentor' : 'application',
            entityRef: '',
            fieldName: '',
            status: a.act,
          }));
        if (active) setLogs(localRows);
        return;
      }

      setLoading(true);
      const res = await apiFetch<{ uploadLogs: UploadLogItem[] }>('/admin/upload-logs');
      if (active) {
        if (res.ok && Array.isArray(res.data.uploadLogs)) {
          setLogs(res.data.uploadLogs);
        }
        setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [adm.audit]);

  const filtered = logs.filter((item) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      item.actorId.toLowerCase().includes(q) ||
      item.actorEmail.toLowerCase().includes(q) ||
      item.bucket.toLowerCase().includes(q) ||
      item.storagePath.toLowerCase().includes(q) ||
      item.entityRef.toLowerCase().includes(q) ||
      item.fieldName.toLowerCase().includes(q) ||
      item.status.toLowerCase().includes(q)
    );
  });

  const exportCsv = () => {
    const hdr = ['Timestamp', 'Actor', 'Email', 'Bucket', 'EntityType', 'EntityRef', 'Field', 'StoragePath', 'Status', 'Error'];
    const csv = [
      hdr.join(','),
      ...filtered.map((item) =>
        [
          item.at,
          item.actorId,
          item.actorEmail,
          item.bucket,
          item.entityType,
          item.entityRef,
          item.fieldName,
          item.storagePath,
          item.status,
          item.errorMessage || '',
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      ),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'hiive-upload-logs.csv';
    link.click();
  };

  return (
    <div className="adm-panel">
      <div className="adm-toolbar" style={{ marginBottom: 12 }}>
        <strong>File Upload & Access Logs ({filtered.length})</strong>
        <button type="button" className="btn btn-s btn-sm" onClick={exportCsv}>
          <Ic name="download" size={14} /> Export Upload Logs CSV
        </button>
      </div>
      {loading ? (
        <p className="muted">Loading upload logs...</p>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>When</th>
                <th>Bucket</th>
                <th>Actor / Ref</th>
                <th>Field</th>
                <th>Traceable Path</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="muted">{item.at}</td>
                  <td><code>{item.bucket}</code></td>
                  <td>
                    <strong>{item.actorId}</strong>
                    {item.entityRef && <div className="muted" style={{ fontSize: 12 }}>{item.entityRef}</div>}
                  </td>
                  <td>{item.fieldName || '—'}</td>
                  <td><code style={{ wordBreak: 'break-all' }}>{item.storagePath}</code></td>
                  <td>
                    <span className={`pill ${item.status === 'failed' ? 'bad' : item.status === 'uploaded' ? 'open' : 'soon'}`}>
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="muted" style={{ textAlign: 'center', padding: 24 }}>
                    No upload log entries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
