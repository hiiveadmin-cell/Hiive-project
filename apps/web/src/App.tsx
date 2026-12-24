import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import type { UserRole } from '@hiive/shared';
import { AppProvider } from './context/AppContext';
import { PublicLayout } from './components/PublicLayout';
import { RequireRole, RoleHome } from './components/RequireRole';
import { HomePage } from './pages/public/HomePage';
import { DomainPage } from './pages/public/DomainPage';
import { AboutPage } from './pages/public/AboutPage';
import { PartnersPage } from './pages/public/PartnersPage';
import { HelpPage } from './pages/public/HelpPage';
import { EventsPage } from './pages/public/EventsPage';
import { VisitPage } from './pages/public/VisitPage';
import { GrievancePage } from './pages/public/GrievancePage';
import { ParticipantGuidePage } from './pages/public/ParticipantGuidePage';
import { RuleBookPage } from './pages/public/RuleBookPage';
import { HackathonPage } from './pages/public/HackathonPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminSignupPage } from './pages/admin/AdminSignupPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { ApplicationsPage } from './pages/admin/ApplicationsPage';
import { ApplicationDetailPage } from './pages/admin/ApplicationDetailPage';
import { MentorsPage } from './pages/admin/MentorsPage';
import { AdminPartnersPage } from './pages/admin/AdminPartnersPage';
import { SchedulePage } from './pages/admin/SchedulePage';
import { ResultsPage } from './pages/admin/ResultsPage';
import { TeamAccessPage } from './pages/admin/TeamAccessPage';
import { AuditLogPage } from './pages/admin/AuditLogPage';
import { ParticipantDashboardPage } from './pages/participant/ParticipantDashboardPage';
import { PartnerDashboardPage } from './pages/partner/PartnerDashboardPage';

const ADMINS: UserRole[] = ['superadmin', 'admin'];
const REVIEWERS: UserRole[] = ['superadmin', 'admin', 'jury', 'partner'];

const guard = (allow: UserRole[], page: React.ReactNode) => (
  <RequireRole allow={allow}>{page}</RequireRole>
);

function WithPublic({ element }: { element: React.ReactNode }) {
  return <PublicLayout>{element}</PublicLayout>;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <HashRouter>
          <AnimatePresence mode="wait">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<WithPublic element={<HomePage />} />} />
              <Route path="/about" element={<WithPublic element={<AboutPage />} />} />
              <Route path="/domains/:key" element={<WithPublic element={<DomainPage />} />} />
              <Route path="/partners" element={<WithPublic element={<PartnersPage />} />} />
              <Route path="/help" element={<WithPublic element={<HelpPage />} />} />
              <Route path="/events" element={<WithPublic element={<EventsPage />} />} />
              <Route path="/visit" element={<WithPublic element={<VisitPage />} />} />
              <Route path="/grievance" element={<WithPublic element={<GrievancePage />} />} />

              {/* Hackathons & Guide */}
              <Route path="/hackathons" element={<WithPublic element={<HackathonPage />} />} />
              <Route path="/hackathons/results" element={<WithPublic element={<HackathonPage defaultTab="results" />} />} />
              <Route path="/hackathons/biodegradable-packaging/guide" element={<WithPublic element={<ParticipantGuidePage />} />} />
              <Route path="/hackathons/biodegradable-packaging/rulebook" element={<WithPublic element={<RuleBookPage />} />} />
              <Route path="/hackathons/:id/:tab" element={<WithPublic element={<HackathonPage />} />} />
              <Route path="/hackathons/:id" element={<WithPublic element={<HackathonPage />} />} />

              {/* Login / Signup */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin/signup" element={<AdminSignupPage />} />
              <Route path="/dashboard" element={<RoleHome />} />
              <Route path="/admin" element={<RoleHome />} />

              {/* Protected Routes */}
              <Route path="/admin/dashboard" element={guard(ADMINS, <AdminDashboardPage />)} />
              <Route path="/admin/applications" element={guard(REVIEWERS, <ApplicationsPage />)} />
              <Route path="/admin/applications/:ref" element={guard(REVIEWERS, <ApplicationDetailPage />)} />
              <Route path="/admin/mentors" element={guard(ADMINS, <MentorsPage />)} />
              <Route path="/admin/partners" element={guard(ADMINS, <AdminPartnersPage />)} />
              <Route path="/admin/schedule" element={guard([...ADMINS, 'jury'], <SchedulePage />)} />
              <Route path="/admin/results" element={guard(REVIEWERS, <ResultsPage />)} />
              <Route path="/admin/team" element={guard(ADMINS, <TeamAccessPage />)} />
              <Route path="/admin/audit" element={guard(ADMINS, <AuditLogPage />)} />

              <Route path="/jury/dashboard" element={guard(['jury'], <AdminDashboardPage />)} />
              <Route path="/partner/dashboard" element={guard(['partner'], <PartnerDashboardPage defaultTab="overview" />)} />
              <Route path="/partner/mentors" element={guard(['partner'], <PartnerDashboardPage defaultTab="mentors" />)} />
              <Route path="/partner/jury" element={guard(['partner'], <PartnerDashboardPage defaultTab="jury" />)} />
              <Route path="/mentor/dashboard" element={guard(['mentor'], <AdminDashboardPage />)} />
              <Route path="/participant/dashboard" element={guard(['participant'], <ParticipantDashboardPage />)} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AnimatePresence>
        </HashRouter>
      </AppProvider>
    </MotionConfig>
  );
}

export default App;