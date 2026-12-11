import { useState } from 'react';
import { AvailMark, HACKS, can, evSlots, hackEn } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';

export function SchedulePage() {
  const { user, adm, updateAdm, logAudit } = useApp();
  const [hk, setHk] = useState(HACKS[0].id);

  if (!user) return null;

  const ev = adm.evals[hk];
  const slots = ev ? evSlots(ev) : [];
  const juryUsers = adm.users.filter((u) => u.role === 'jury' && u.hacks.includes(hk));

  // Jury member view
  if (user.role === 'jury' && can('availability', user)) {
    const myAvail = ev?.avail[user.id]?.s || {};

    const cycleMark = (slot: string) => {
      const cur = myAvail[slot] || 'n';
      const next: AvailMark = cur === 'n' ? 'y' : cur === 'y' ? 'm' : 'n';
      updateAdm((prev) => ({
        ...prev,
        evals: {
          ...prev.evals,
          [hk]: {
            ...prev.evals[hk],
            avail: {
              ...prev.evals[hk].avail,
              [user.id]: {
                s: { ...(prev.evals[hk].avail[user.id]?.s || {}), [slot]: next },
                note: prev.evals[hk].avail[user.id]?.note || '',
                at: new Date().toLocaleDateString('en-GB'),
              },
            },
          },
        },
      }));
    };

    return (
      <AdminShell title="Evaluation schedule">
        <PageTransition keyId="adm-sched-jury">
          <div className="adm-panel">
            <h3>{hackEn(hk)} — {ev?.round}</h3>
            <p className="muted">
              Click a slot to toggle availability: <span className="pill open">Available</span> ·{' '}
              <span className="pill soon">Maybe</span> · <span className="pill mute">Unavailable</span>
            </p>
            <div className="slot-grid" style={{ marginTop: 14 }}>
              {slots.map((sl) => {
                const mk = myAvail[sl] || 'n';
                const [d, b] = sl.split('|');
                return (
                  <button
                    key={sl}
                    type="button"
                    className={`slot-btn${mk === 'y' ? ' on' : ''}`}
                    onClick={() => cycleMark(sl)}
                  >
                    <strong>{d} · {b === 'am' ? 'Morning' : 'Afternoon'}</strong>
                    <span>{mk === 'y' ? 'Available ✓' : mk === 'm' ? 'If needed' : 'Not marked'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </PageTransition>
      </AdminShell>
    );
  }

  // Admin scheduler view
  const autoBuildSchedule = () => {
    if (!ev) return;
    const elig = adm.apps.filter((a) => a.hack === hk && a.status === 'eligible').map((a) => a.ref);
    const bestSlot = slots.find((sl) => juryUsers.filter((j) => ev.avail[j.id]?.s?.[sl] === 'y').length >= 2) || slots[0];
    if (!bestSlot) return;

    const newSessions = [
      {
        id: `s-${Date.now()}`,
        slot: bestSlot,
        jury: juryUsers.map((j) => j.id),
        teams: elig.slice(0, 6),
      },
    ];
    updateAdm((prev) => ({
      ...prev,
      evals: {
        ...prev.evals,
        [hk]: { ...prev.evals[hk], sessions: newSessions },
      },
    }));
    logAudit('Generated evaluation schedule', `${hackEn(hk)} · ${newSessions[0].teams.length} teams in ${bestSlot}`);
  };

  const sendInvites = () => {
    if (!ev) return;
    updateAdm((prev) => ({
      ...prev,
      evals: {
        ...prev.evals,
        [hk]: {
          ...prev.evals[hk],
          log: [
            {
              at: 'Just now',
              by: user.name,
              ch: ['Email', 'SMS'],
              n: ev.sessions.reduce((s, x) => s + x.teams.length, 0),
              j: juryUsers.length,
              kind: 'invites sent',
            },
            ...prev.evals[hk].log,
          ],
        },
      },
    }));
    logAudit('Sent evaluation schedule invites', `${hackEn(hk)} · Email + SMS`);
  };

  return (
    <AdminShell title="Evaluation schedule">
      <PageTransition keyId="adm-sched">
        <div className="ev-chips" style={{ marginBottom: 16 }}>
          {HACKS.map((h) => (
            <button
              key={h.id}
              type="button"
              className={`chip${hk === h.id ? ' on' : ''}`}
              onClick={() => setHk(h.id)}
            >
              {h.en.n}
            </button>
          ))}
        </div>

        {ev && (
          <div className="adm-cards">
            <div className="adm-panel">
              <h3>{ev.round} ({ev.mode})</h3>
              <p className="muted">
                Window: {ev.from} to {ev.to} · {ev.mins} mins per pitch · {ev.place}
              </p>

              <h4 style={{ marginTop: 16 }}>Jury Availability ({Object.keys(ev.avail).length}/{juryUsers.length} responded)</h4>
              <div className="adm-table-wrap" style={{ marginTop: 8 }}>
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Jury Member</th>
                      {slots.slice(0, 6).map((sl) => (
                        <th key={sl}>{sl.replace('|', ' ')}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {juryUsers.map((j) => (
                      <tr key={j.id}>
                        <td><strong>{j.name}</strong></td>
                        {slots.slice(0, 6).map((sl) => {
                          const v = ev.avail[j.id]?.s?.[sl];
                          return (
                            <td key={sl}>
                              <span className={`pill ${v === 'y' ? 'open' : v === 'm' ? 'soon' : 'mute'}`}>
                                {v === 'y' ? 'Yes' : v === 'm' ? 'Maybe' : '—'}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="hcard-act" style={{ marginTop: 16 }}>
                <button type="button" className="btn btn-p btn-sm" onClick={autoBuildSchedule}>
                  <Ic name="calendar" size={14} /> Auto-generate session
                </button>
                <button
                  type="button"
                  className="btn btn-s btn-sm"
                  disabled={ev.sessions.length === 0}
                  onClick={sendInvites}
                >
                  Send Email & SMS Invites
                </button>
              </div>
            </div>

            <div className="adm-panel">
              <h3>Scheduled Sessions ({ev.sessions.length})</h3>
              {ev.sessions.length === 0 ? (
                <p className="muted">No sessions built yet. Click "Auto-generate session" to pair available jury slots with eligible teams.</p>
              ) : (
                ev.sessions.map((s) => (
                  <div key={s.id} className="gsec-card" style={{ marginBottom: 10 }}>
                    <strong>Slot: {s.slot.replace('|', ' · ').toUpperCase()}</strong>
                    <div className="muted">Jury panel: {s.jury.length} members · Teams: {s.teams.join(', ')}</div>
                  </div>
                ))
              )}

              {ev.log.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <h4>Notification History</h4>
                  {ev.log.map((l, i) => (
                    <div key={i} className="muted" style={{ fontSize: 13, marginTop: 4 }}>
                      {l.at} · {l.by} · {l.kind} ({l.ch.join('+')})
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </PageTransition>
    </AdminShell>
  );
}
