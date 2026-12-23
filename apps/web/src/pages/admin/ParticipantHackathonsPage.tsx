import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { DOM, HACKS } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from './AdminShell';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { getParticipantApplications } from '../../lib/participantPortal';
import '../../styles/participantPortal.css';

export function ParticipantHackathonsPage() {
  const { user, adm, refreshAdminState } = useApp();

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  if (!user) return null;

  const myApps = getParticipantApplications(user, adm.apps);

  return (
    <AdminShell title="Hackathons">
      <PageTransition keyId="participant-hackathons">
        <p className="mt-welcome">
          Select any hackathon below to open its hackathon page, view rules, or submit your team registration.
        </p>

        <div className="pt-hack-grid">
          {HACKS.map((h) => {
            const domain = DOM[h.dom];
            const isOpen = h.st === 'open';
            const registeredApp = myApps.find((a) => a.hack === h.id);

            return (
              <Link
                key={h.id}
                to={`/hackathons/${h.id}/register`}
                className="pt-hack-card"
                style={{ ['--acc' as string]: domain?.c || '#F2A007' }}
              >
                <div className="pt-hack-top">
                  <span className={`pill ${isOpen ? 'open' : 'soon'}`}>
                    {isOpen ? 'Open for registration' : 'Opening soon'}
                  </span>
                  {domain && (
                    <span className="dtag">
                      <Ic name={domain.ic} size={14} /> {domain.en.n}
                    </span>
                  )}
                </div>

                <h3>{h.en.n}</h3>
                <p className="pt-hack-desc">{h.en.d}</p>

                <div className="phases">
                  {h.en.ph.map((phase) => (
                    <span key={phase}>{phase}</span>
                  ))}
                </div>

                <div className="pt-hack-meta">
                  <div>
                    <Ic name="users" size={15} />
                    <span>{h.en.who}</span>
                  </div>
                  <div>
                    <Ic name="calendar" size={15} />
                    <span>{h.en.when}</span>
                  </div>
                </div>

                <div className="pt-hack-foot">
                  {registeredApp ? (
                    <span className="pill open">
                      Registered · {registeredApp.team} ({registeredApp.ref})
                    </span>
                  ) : (
                    <span className="muted" style={{ fontSize: '0.84rem' }}>
                      Not registered yet
                    </span>
                  )}
                  <span className="pt-hack-cta">
                    Open hackathon <Ic name="arrow" size={15} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </PageTransition>
    </AdminShell>
  );
}
