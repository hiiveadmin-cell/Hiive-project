import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Ic } from '../../components/Icons';
import { PageTransition } from '../../components/MotionPrimitives';
import { PartnersSection } from '../../components/PartnersSection';
import { PartnerPortalCard } from '../../components/PartnerPortalCard';

export function PartnersPage() {
  const { L } = useApp();

  return (
    <PageTransition keyId="partners">
      <section className="page-hero pattern" style={{ ['--acc' as string]: '#F2A007' }}>
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">{L('Home', 'मुख्यपृष्ठ')}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{L('Our Partners', 'आमचे भागीदार')}</span>
          </nav>
          <div className="ph-row">
            <div className="ph-ic"><Ic name="users" size={32} /></div>
            <div>
              <h1>{L('Our Partners', 'आमचे भागीदार')}</h1>
              <p className="lead">
                {L(
                  'Industry leaders, foundations and knowledge institutions collaborating with HiiVE to solve real problems across Maharashtra.',
                  'महाराष्ट्रातील खऱ्या समस्या सोडवण्यासाठी HiiVE सोबत काम करणारे उद्योग, संस्था आणि ज्ञान केंद्रे.'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <PartnersSection />
          <PartnerPortalCard />
        </div>
      </section>
    </PageTransition>
  );
}