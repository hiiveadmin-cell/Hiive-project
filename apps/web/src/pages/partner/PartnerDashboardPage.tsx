import { useEffect } from 'react';
import { resolvePartnerOrganizationDefaults } from '@hiive/shared';
import { useApp } from '../../context/AppContext';
import { AdminShell } from '../admin/AdminShell';
import { PartnerMentorPanel } from '../../components/PartnerMentorPanel';
import { PartnerJuryPanel } from '../../components/PartnerJuryPanel';
import { PageTransition } from '../../components/MotionPrimitives';

type PartnerTab = 'overview' | 'mentors' | 'jury';

export function PartnerDashboardPage({ defaultTab = 'overview' }: { defaultTab?: PartnerTab }) {
  const { user, adm, refreshAdminState } = useApp();

  useEffect(() => {
    void refreshAdminState();
  }, [refreshAdminState]);

  if (!user) return null;

  const orgDefaults = resolvePartnerOrganizationDefaults(user);
  const myMentors = adm.mentors.filter((m) => m.partnerId === user.id);
  const myJuries = (adm.juryMembers || []).filter((j) => j.partnerId === user.id);

  const pageTitle =
    defaultTab === 'mentors'
      ? 'Partner · Mentors'
      : defaultTab === 'jury'
        ? 'Partner · Jury'
        : 'Partner Dashboard';

  return (
    <AdminShell title={pageTitle}>
      <PageTransition keyId={`partner-${defaultTab}`}>
        {defaultTab === 'overview' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            <div className="adm-panel">
              <div className="muted">Partner Organisation</div>
              <strong style={{ fontSize: 20 }}>{orgDefaults.org}</strong>
              <div className="muted" style={{ fontSize: 12 }}>
                {user.partnerCategory || 'Partner'}
              </div>
            </div>
            <div className="adm-panel">
              <div className="muted">Approved Mentors</div>
              <strong style={{ fontSize: 22 }}>
                {myMentors.filter((m) => m.status === 'approved').length}
              </strong>
              <div className="muted" style={{ fontSize: 12 }}>
                Approved automatically without admin verification
              </div>
            </div>
            <div className="adm-panel">
              <div className="muted">Approved Jury Members</div>
              <strong style={{ fontSize: 22 }}>
                {myJuries.filter((j) => j.status === 'approved').length}
              </strong>
              <div className="muted" style={{ fontSize: 12 }}>
                Approved automatically without admin verification
              </div>
            </div>
          </div>
        )}

        {defaultTab === 'mentors' && <PartnerMentorPanel />}
        {defaultTab === 'jury' && <PartnerJuryPanel />}
      </PageTransition>
    </AdminShell>
  );
}
