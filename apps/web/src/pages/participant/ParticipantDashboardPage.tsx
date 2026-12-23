import { Link } from 'react-router-dom';
import { hackEn, type ApplicationRecord, type AppStatus } from '@hiive/shared';
import { useApp } from '../../context/AppContext';

const STATUS: Record<AppStatus, { label: string; next: string; step: number }> = {
  submitted: { label: 'Registered: eligibility check pending', next: 'The HiiVE team will check eligibility. You will hear by email.', step: 1 },
  eligible: { label: 'Eligible: under jury review', next: 'The jury is scoring submissions. Results go to your Team Lead by email and appear here.', step: 2 },
  ineligible: { label: 'Not eligible', next: '', step: 1 },
  shortlisted: { label: 'Shortlisted for Round 2', next: 'Sign the participation agreement and NDA, then join onboarding. Your mentor will contact you.', step: 3 },
  waitlisted: { label: 'On the reserve list', next: 'Keep your team ready. If a shortlisted team withdraws, we will contact you.', step: 2 },
  notselected: { label: 'Not moving forward', next: 'Thank you for taking part.', step: 2 },
};

const STEPS = ['Registered', 'Eligibility check', 'Round 1 review', 'Round 2 prototype', 'Grand Finale'];

export function ParticipantDashboardPage() {
  const { user, adm, signOut } = useApp();
  if (!user) return null;

  const email = user.email.toLowerCase();
  const myApps = adm.apps.filter((a) => a.members.some((m) => m.email.trim().toLowerCase() === email));

  const renderApp = (a: ApplicationRecord) => {
    const result = adm.results[a.hack];
    const published = result?.status === 'published';
    // Shortlist decisions stay hidden until the result is published
    const status: AppStatus =
      !published && ['shortlisted', 'waitlisted', 'notselected'].includes(a.status) ? 'eligible' : a.status;
    const info = STATUS[status];
    const row = published ? [...result.rows, ...result.wait].find((r) => r.ref === a.ref) : undefined;
    const mentors = a.mentors.map((r) => adm.mentors.find((m) => m.id === r.id)).filter((m) => m !== undefined);
    const stopped = status === 'ineligible' || status === 'notselected';

    return (
      <div key={a.ref}>
        <div className="adm-panel" style={{ marginBottom: 16 }}>
          <p className="muted">{a.ref} · {hackEn(a.hack)}</p>
          <h2>{a.team}</h2>
          <p>{a.title}</p>
          <p><strong>{info.label}</strong> · {a.cat} · Submitted {a.submitted.slice(0, 10)}</p>
        </div>

        <ol style={{ display: 'flex', flexWrap: 'wrap', gap: 8, listStyle: 'none', padding: 0, marginBottom: 16 }}>
          {STEPS.map((s, i) => (
            <li
              key={s}
              className="adm-panel"
              style={{ flex: '1 1 140px', opacity: i <= info.step ? 1 : 0.5, fontWeight: i === info.step ? 700 : 400 }}
            >
              {i < info.step ? '✓' : i === info.step && stopped ? '✕' : i + 1}. {s}
            </li>
          ))}
        </ol>

        {info.next && <div className="adm-banner warn"><span><strong>What happens next:</strong> {info.next}</span></div>}

        {status === 'ineligible' && (
          <div className="adm-panel" style={{ marginBottom: 16 }}>
            <h3>Eligibility result</h3>
            <p><strong>Reason:</strong> {a.screen?.reason || 'See the email sent to your Team Lead.'}</p>
          </div>
        )}

        {row && (
          <div className="adm-panel" style={{ marginBottom: 16 }}>
            <h3>Jury result</h3>
            <p><strong>Score:</strong> {row.score} / 100</p>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          <div className="adm-panel">
            <h3>Your registration</h3>
            <p><strong>Category:</strong> {a.cat}</p>
            <p><strong>Team:</strong> {a.members.map((m) => m.name + (m.lead ? ' (Lead)' : '')).join(', ')}</p>
            <p><strong>Solution deck:</strong> {a.deck?.name || '—'}</p>
            <p><strong>Solution video:</strong> {a.video?.name || '—'}</p>
            <p><strong>Proposed solution:</strong> {a.sol || '—'}</p>
          </div>

          <div>
            <div className="adm-panel" style={{ marginBottom: 16 }}>
              <h3>Your mentor</h3>
              {mentors.length ? (
                mentors.map((m) => <p key={m.id}><strong>{m.name}</strong><br />{m.org}</p>)
              ) : (
                <p className="muted">Mentors are assigned to shortlisted teams.</p>
              )}
            </div>
            <div className="adm-panel">
              <h3>Help desk</h3>
              <p>Quote your reference <strong>{a.ref}</strong> when you write to us.</p>
              <Link to="/grievance" className="btn btn-s btn-sm">Raise a query</Link>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: 32 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 16 }}>
        <div>
          <h1>My application</h1>
          <p className="muted">Welcome, {user.name}</p>
        </div>
        <button type="button" className="btn btn-s" onClick={signOut}>Sign out</button>
      </div>

      {myApps.length === 0 ? (
        <div className="adm-panel">
          <h3>No application is linked to your account yet</h3>
          <p>Register your team to see your application here.</p>
          <Link to="/hackathons/biodegradable-packaging/register" className="btn btn-p">Register for the challenge</Link>
        </div>
      ) : (
        myApps.map(renderApp)
      )}
    </div>
  );
}