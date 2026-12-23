import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AppProvider } from './context/AppContext';
import { PublicLayout } from './components/PublicLayout';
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
import { MentorProfilePage } from './pages/admin/MentorProfilePage';
import { MentorPersonalDetailsPage } from './pages/admin/MentorPersonalDetailsPage';
import { ParticipantHackathonsPage } from './pages/admin/ParticipantHackathonsPage';
import { ParticipantPersonalDetailPage } from './pages/admin/ParticipantPersonalDetailPage';
import { SchedulePage } from './pages/admin/SchedulePage';
import { ResultsPage } from './pages/admin/ResultsPage';
import { TeamAccessPage } from './pages/admin/TeamAccessPage';
import { AuditLogPage } from './pages/admin/AuditLogPage';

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

              {/* Admin / Jury / Mentor / Partner / Superadmin Console */}
              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin/signup" element={<AdminSignupPage />} />
              <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
              <Route path="/admin/applications" element={<ApplicationsPage />} />
              <Route path="/admin/applications/:ref" element={<ApplicationDetailPage />} />
              <Route path="/admin/mentors" element={<MentorsPage />} />
              <Route path="/admin/mentors/:id" element={<MentorProfilePage />} />
              <Route path="/admin/personal-details" element={<MentorPersonalDetailsPage />} />
              <Route path="/admin/hackathons" element={<ParticipantHackathonsPage />} />
              <Route path="/admin/personal-detail" element={<ParticipantPersonalDetailPage />} />
              <Route path="/admin/schedule" element={<SchedulePage />} />
              <Route path="/admin/results" element={<ResultsPage />} />
              <Route path="/admin/team" element={<TeamAccessPage />} />
              <Route path="/admin/audit" element={<AuditLogPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AnimatePresence>
        </HashRouter>
      </AppProvider>
    </MotionConfig>
  );
}

export default App;
