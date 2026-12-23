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
import { MentorProfilePage } from './pages/admin/MentorProfilePage';
import { MentorPersonalDetailsPage } from './pages/admin/MentorPersonalDetailsPage';
import { ParticipantHackathonsPage } from './pages/admin/ParticipantHackathonsPage';
import { ParticipantPersonalDetailPage } from './pages/admin/ParticipantPersonalDetailPage';
import { SchedulePage } from './pages/admin/SchedulePage';
import { ResultsPage } from './pages/admin/ResultsPage';
import { TeamAccessPage } from './pages/admin/TeamAccessPage';
import { AuditLogPage } from './pages/admin/AuditLogPage';
import { UnauthorizedPathPage } from './pages/public/UnauthorizedPathPage';
import { RoleRouteGuard } from './components/RoleRouteGuard';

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

              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin/signup" element={<AdminSignupPage />} />

              <Route path="/participant" element={<Navigate to="/participant/dashboard" replace />} />
              <Route
                path="/participant/dashboard"
                element={<RoleRouteGuard allowedRoles={['participant']}><AdminDashboardPage /></RoleRouteGuard>}
              />
              <Route
                path="/participant/hackathons"
                element={<RoleRouteGuard allowedRoles={['participant']}><ParticipantHackathonsPage /></RoleRouteGuard>}
              />
              <Route
                path="/participant/personal-detail"
                element={<RoleRouteGuard allowedRoles={['participant']}><ParticipantPersonalDetailPage /></RoleRouteGuard>}
              />

              <Route path="/mentor" element={<Navigate to="/mentor/dashboard" replace />} />
              <Route
                path="/mentor/dashboard"
                element={<RoleRouteGuard allowedRoles={['mentor']}><AdminDashboardPage /></RoleRouteGuard>}
              />
              <Route
                path="/mentor/applications"
                element={<RoleRouteGuard allowedRoles={['mentor']}><ApplicationsPage /></RoleRouteGuard>}
              />
              <Route
                path="/mentor/applications/:ref"
                element={<RoleRouteGuard allowedRoles={['mentor']}><ApplicationDetailPage /></RoleRouteGuard>}
              />
              <Route
                path="/mentor/personal-details"
                element={<RoleRouteGuard allowedRoles={['mentor']}><MentorPersonalDetailsPage /></RoleRouteGuard>}
              />

              <Route path="/jury" element={<Navigate to="/jury/dashboard" replace />} />
              <Route
                path="/jury/dashboard"
                element={<RoleRouteGuard allowedRoles={['jury']}><AdminDashboardPage /></RoleRouteGuard>}
              />
              <Route
                path="/jury/applications"
                element={<RoleRouteGuard allowedRoles={['jury']}><ApplicationsPage /></RoleRouteGuard>}
              />
              <Route
                path="/jury/applications/:ref"
                element={<RoleRouteGuard allowedRoles={['jury']}><ApplicationDetailPage /></RoleRouteGuard>}
              />
              <Route
                path="/jury/schedule"
                element={<RoleRouteGuard allowedRoles={['jury']}><SchedulePage /></RoleRouteGuard>}
              />
              <Route
                path="/jury/results"
                element={<RoleRouteGuard allowedRoles={['jury']}><ResultsPage /></RoleRouteGuard>}
              />

              <Route path="/partner" element={<Navigate to="/partner/dashboard" replace />} />
              <Route
                path="/partner/dashboard"
                element={<RoleRouteGuard allowedRoles={['partner']}><AdminDashboardPage /></RoleRouteGuard>}
              />
              <Route
                path="/partner/mentors"
                element={<RoleRouteGuard allowedRoles={['partner']}><MentorsPage /></RoleRouteGuard>}
              />
              <Route
                path="/partner/mentors/:id"
                element={<RoleRouteGuard allowedRoles={['partner']}><MentorProfilePage /></RoleRouteGuard>}
              />

              <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
              <Route
                path="/admin/dashboard"
                element={<RoleRouteGuard allowedRoles={['admin', 'superadmin']}><AdminDashboardPage /></RoleRouteGuard>}
              />
              <Route
                path="/admin/applications"
                element={<RoleRouteGuard allowedRoles={['admin', 'superadmin']}><ApplicationsPage /></RoleRouteGuard>}
              />
              <Route
                path="/admin/applications/:ref"
                element={<RoleRouteGuard allowedRoles={['admin', 'superadmin']}><ApplicationDetailPage /></RoleRouteGuard>}
              />
              <Route
                path="/admin/mentors"
                element={<RoleRouteGuard allowedRoles={['admin', 'superadmin']}><MentorsPage /></RoleRouteGuard>}
              />
              <Route
                path="/admin/mentors/:id"
                element={<RoleRouteGuard allowedRoles={['admin', 'superadmin']}><MentorProfilePage /></RoleRouteGuard>}
              />
              <Route
                path="/admin/schedule"
                element={<RoleRouteGuard allowedRoles={['admin', 'superadmin']}><SchedulePage /></RoleRouteGuard>}
              />
              <Route
                path="/admin/results"
                element={<RoleRouteGuard allowedRoles={['admin', 'superadmin']}><ResultsPage /></RoleRouteGuard>}
              />
              <Route
                path="/admin/team"
                element={<RoleRouteGuard allowedRoles={['superadmin']}><TeamAccessPage /></RoleRouteGuard>}
              />
              <Route
                path="/admin/audit"
                element={<RoleRouteGuard allowedRoles={['admin', 'superadmin']}><AuditLogPage /></RoleRouteGuard>}
              />

              <Route path="/participant/*" element={<UnauthorizedPathPage />} />
              <Route path="/mentor/*" element={<UnauthorizedPathPage />} />
              <Route path="/jury/*" element={<UnauthorizedPathPage />} />
              <Route path="/partner/*" element={<UnauthorizedPathPage />} />
              <Route path="/admin/*" element={<UnauthorizedPathPage />} />
              <Route path="*" element={<UnauthorizedPathPage />} />
            </Routes>
          </AnimatePresence>
        </HashRouter>
      </AppProvider>
    </MotionConfig>
  );
}

export default App;