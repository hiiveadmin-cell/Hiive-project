import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import type { UserRole } from '@hiive/shared';
import { AppProvider } from './context/AppContext';
import { LegacyHashRedirect } from './components/LegacyHashRedirect';
import { PublicLayout } from './components/PublicLayout';
import { RequireRole, RoleHome } from './components/RequireRole';
import { LOGIN_PATH, SIGNUP_PATH } from './lib/authPaths';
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
import { JuryLoginPage } from './pages/admin/JuryLoginPage';
import { JuryPersonalDetailsPage } from './pages/admin/JuryPersonalDetailsPage';
import { JuryMembersPage } from './pages/admin/JuryMembersPage';
import { JuryProfilePage } from './pages/admin/JuryProfilePage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { ApplicationsPage } from './pages/admin/ApplicationsPage';
import { ApplicationDetailPage } from './pages/admin/ApplicationDetailPage';
import { MentorsPage } from './pages/admin/MentorsPage';
import { MentorProfilePage } from './pages/admin/MentorProfilePage';
import { MentorPersonalDetailsPage } from './pages/admin/MentorPersonalDetailsPage';
import { ParticipantHackathonsPage } from './pages/admin/ParticipantHackathonsPage';
import { ParticipantMentorPage } from './pages/admin/ParticipantMentorPage';
import { ParticipantPersonalDetailPage } from './pages/admin/ParticipantPersonalDetailPage';
import { AdminPartnersPage } from './pages/admin/AdminPartnersPage';
import { ScoringMetricsPage } from './pages/admin/ScoringMetricsPage';
import { SchedulePage } from './pages/admin/SchedulePage';
import { ResultsPage } from './pages/admin/ResultsPage';
import { TeamAccessPage } from './pages/admin/TeamAccessPage';
import { AuditLogPage } from './pages/admin/AuditLogPage';
import { UnauthorizedPathPage } from './pages/public/UnauthorizedPathPage';
import { ParticipantDashboardPage } from './pages/participant/ParticipantDashboardPage';
import { PartnerDashboardPage } from './pages/partner/PartnerDashboardPage';

const ADMINS: UserRole[] = ['superadmin', 'admin'];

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
        <BrowserRouter>
          <LegacyHashRedirect />
          <AnimatePresence mode="wait">
            <Routes>
              <Route path="/" element={<WithPublic element={<HomePage />} />} />
              <Route path="/about" element={<WithPublic element={<AboutPage />} />} />
              <Route path="/domains/:key" element={<WithPublic element={<DomainPage />} />} />
              <Route path="/partners" element={<WithPublic element={<PartnersPage />} />} />
              <Route path="/help" element={<WithPublic element={<HelpPage />} />} />
              <Route path="/events" element={<WithPublic element={<EventsPage />} />} />
              <Route path="/visit" element={<WithPublic element={<VisitPage />} />} />
              <Route path="/grievance" element={<WithPublic element={<GrievancePage />} />} />

              <Route path="/hackathons" element={<WithPublic element={<HackathonPage />} />} />
              <Route path="/hackathons/results" element={<WithPublic element={<HackathonPage defaultTab="results" />} />} />
              <Route path="/hackathons/biodegradable-packaging/guide" element={<WithPublic element={<ParticipantGuidePage />} />} />
              <Route path="/hackathons/biodegradable-packaging/rulebook" element={<WithPublic element={<RuleBookPage />} />} />
              <Route path="/hackathons/:id/:tab" element={<WithPublic element={<HackathonPage />} />} />
              <Route path="/hackathons/:id" element={<WithPublic element={<HackathonPage />} />} />

              <Route path={LOGIN_PATH} element={<AdminLoginPage />} />
              <Route path="/admin/login" element={<Navigate to={LOGIN_PATH} replace />} />
              <Route path={SIGNUP_PATH} element={<AdminSignupPage />} />
              <Route path="/admin/signup" element={<Navigate to={SIGNUP_PATH} replace />} />
              <Route path="/jury/login" element={<JuryLoginPage />} />
              <Route path="/jury/signup" element={<AdminSignupPage defaultRole="jury" />} />
              <Route path="/dashboard" element={<RoleHome />} />

              <Route path="/participant" element={<Navigate to="/participant/dashboard" replace />} />
              <Route path="/participant/dashboard" element={guard(['participant'], <AdminDashboardPage />)} />
              <Route path="/participant/hackathons" element={guard(['participant'], <ParticipantHackathonsPage />)} />
              <Route path="/participant/mentor" element={guard(['participant'], <ParticipantMentorPage />)} />
              <Route path="/participant/personal-detail" element={guard(['participant'], <ParticipantPersonalDetailPage />)} />

              <Route path="/mentor" element={<Navigate to="/mentor/dashboard" replace />} />
              <Route path="/mentor/dashboard" element={guard(['mentor'], <AdminDashboardPage />)} />
              <Route path="/mentor/applications" element={guard(['mentor'], <ApplicationsPage />)} />
              <Route path="/mentor/applications/:ref" element={guard(['mentor'], <ApplicationDetailPage />)} />
              <Route path="/mentor/personal-details" element={guard(['mentor'], <MentorPersonalDetailsPage />)} />

              <Route path="/jury" element={<Navigate to="/jury/dashboard" replace />} />
              <Route path="/jury/dashboard" element={guard(['jury'], <AdminDashboardPage />)} />
              <Route path="/jury/teams" element={guard(['jury'], <ApplicationsPage />)} />
              <Route path="/jury/teams/:ref" element={guard(['jury'], <ApplicationDetailPage />)} />
              <Route path="/jury/applications" element={guard(['jury'], <ApplicationsPage />)} />
              <Route path="/jury/applications/:ref" element={guard(['jury'], <ApplicationDetailPage />)} />
              <Route path="/jury/schedule" element={guard(['jury'], <SchedulePage />)} />
              <Route path="/jury/results" element={guard(['jury'], <ResultsPage />)} />
              <Route path="/jury/personal-details" element={guard(['jury'], <JuryPersonalDetailsPage />)} />

              <Route path="/partner" element={<Navigate to="/partner/dashboard" replace />} />
              <Route path="/partner/mentors/:id" element={guard(['partner'], <MentorProfilePage />)} />
              <Route path="/partner/jury/:id" element={guard(['partner'], <JuryProfilePage />)} />

              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/dashboard" element={guard(ADMINS, <AdminDashboardPage />)} />
              <Route path="/admin/applications" element={guard(ADMINS, <ApplicationsPage />)} />
              <Route path="/admin/applications/:ref" element={guard(ADMINS, <ApplicationDetailPage />)} />
              <Route path="/admin/mentors" element={guard(ADMINS, <MentorsPage />)} />
              <Route path="/admin/mentors/:id" element={guard(ADMINS, <MentorProfilePage />)} />
              <Route path="/admin/jury" element={guard(ADMINS, <JuryMembersPage />)} />
              <Route path="/admin/jury/:id" element={guard(ADMINS, <JuryProfilePage />)} />
              <Route path="/admin/scoring-metrics" element={guard(ADMINS, <ScoringMetricsPage />)} />
              <Route path="/admin/schedule" element={guard(ADMINS, <SchedulePage />)} />
              <Route path="/admin/results" element={guard(ADMINS, <ResultsPage />)} />
              <Route path="/admin/team" element={guard(['superadmin'], <TeamAccessPage />)} />
              <Route path="/admin/audit" element={guard(ADMINS, <AuditLogPage />)} />
              <Route path="/admin/partners" element={guard(ADMINS, <AdminPartnersPage />)} />

              <Route path="/partner/dashboard" element={guard(['partner'], <PartnerDashboardPage defaultTab="overview" />)} />
              <Route path="/partner/mentors" element={guard(['partner'], <PartnerDashboardPage defaultTab="mentors" />)} />
              <Route path="/partner/jury" element={guard(['partner'], <PartnerDashboardPage defaultTab="jury" />)} />
              <Route path="/participant/*" element={<UnauthorizedPathPage />} />
              <Route path="/mentor/*" element={<UnauthorizedPathPage />} />
              <Route path="/jury/*" element={<UnauthorizedPathPage />} />
              <Route path="/partner/*" element={<UnauthorizedPathPage />} />
              <Route path="/admin/*" element={<UnauthorizedPathPage />} />
              <Route path="*" element={<UnauthorizedPathPage />} />
            </Routes>
          </AnimatePresence>
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}

export default App;