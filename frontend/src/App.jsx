import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import AppNavbar from './components/Navbar';
import RegistrationForm from './components/RegistrationForm';
import VerificationPage from './components/VerificationPage';
import Dashboard from './components/Dashboard';
import BlockchainLogViewer from './components/BlockchainLogViewer';
import FraudAlertPanel from './components/FraudAlertPanel';
import TeamCardPage from './components/TeamCardPage';
import PrivacyPolicy from './components/PrivacyPolicy';

// Screens
import HomePage from './screens/HomePage';
import LandingPage from './screens/LandingPage';
import LoginPage from './screens/LoginPage';
import CaseListPage from './screens/CaseListPage';
import SchoolsManagementPage from './screens/SchoolsManagementPage';
import RegistrarsManagementPage from './screens/RegistrarsManagementPage';
import AthleteDetailPage from './screens/AthleteDetailPage';
import CameraReadinessPage from './screens/CameraReadinessPage';
import RosterPrefetchPage from './screens/RosterPrefetchPage';
import OfflineQueuePage from './screens/OfflineQueuePage';
import PublicEligibilityPage from './screens/PublicEligibilityPage';
import AppealSubmissionPage from './screens/AppealSubmissionPage';
import GuardianNotificationPage from './screens/GuardianNotificationPage';
import DecisiveSignalFreezePage from './screens/DecisiveSignalFreezePage';
import AdjudicatorDecisionPage from './screens/AdjudicatorDecisionPage';
import AdjudicatorNotificationPage from './screens/AdjudicatorNotificationPage';
import RegistryApiDocsPage from './screens/RegistryApiDocsPage';
import AnchorAuditViewPage from './screens/AnchorAuditViewPage';

// Role constants
const ADMIN = ['admin'];
const REGISTRAR = ['registrar', 'admin'];
const FIELD_OP = ['field_operator', 'admin', 'registrar'];
const ADJUDICATOR = ['adjudicator', 'admin'];
const DHA = ['dha_officer', 'admin'];
const ATHLETE_GUARDIAN = ['athlete', 'guardian'];
const ALL_AUTH = ['athlete', 'guardian', 'field_operator', 'registrar', 'adjudicator', 'spectator', 'admin', 'dha_officer'];

// Public root: the landing page for visitors, the working home for signed-in users.
const RootPage = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <HomePage /> : <LandingPage />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="d-flex flex-column min-vh-100" style={{ background: 'var(--at-surface-page)' }}>
          <AppNavbar />

          <main className="container py-4 flex-grow-1">
            <Routes>
              {/* Public routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<RootPage />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/eligibility/:did" element={<PublicEligibilityPage />} />
              <Route path="/team-card/:did" element={<TeamCardPage />} />

              {/* Protected routes */}
              <Route path="/dashboard" element={
                <ProtectedRoute allowedRoles={ADMIN}>
                  <Dashboard />
                </ProtectedRoute>
              } />
              <Route path="/register" element={
                <ProtectedRoute allowedRoles={REGISTRAR}>
                  <RegistrationForm />
                </ProtectedRoute>
              } />
              <Route path="/verify" element={
                <ProtectedRoute allowedRoles={FIELD_OP}>
                  <VerificationPage />
                </ProtectedRoute>
              } />
              <Route path="/logs" element={
                <ProtectedRoute allowedRoles={ADMIN}>
                  <BlockchainLogViewer />
                </ProtectedRoute>
              } />
              <Route path="/fraud-alerts" element={
                <ProtectedRoute allowedRoles={ADMIN}>
                  <FraudAlertPanel />
                </ProtectedRoute>
              } />
              <Route path="/cases" element={
                <ProtectedRoute allowedRoles={ADJUDICATOR}>
                  <CaseListPage />
                </ProtectedRoute>
              } />
              <Route path="/schools" element={
                <ProtectedRoute allowedRoles={ADMIN}>
                  <SchoolsManagementPage />
                </ProtectedRoute>
              } />
              <Route path="/registrars" element={
                <ProtectedRoute allowedRoles={ADMIN}>
                  <RegistrarsManagementPage />
                </ProtectedRoute>
              } />
              <Route path="/athlete/:did" element={
                <ProtectedRoute allowedRoles={REGISTRAR}>
                  <AthleteDetailPage />
                </ProtectedRoute>
              } />
              <Route path="/camera-check" element={
                <ProtectedRoute allowedRoles={FIELD_OP}>
                  <CameraReadinessPage />
                </ProtectedRoute>
              } />
              <Route path="/roster" element={
                <ProtectedRoute allowedRoles={FIELD_OP}>
                  <RosterPrefetchPage />
                </ProtectedRoute>
              } />
              <Route path="/offline-queue" element={
                <ProtectedRoute allowedRoles={FIELD_OP}>
                  <OfflineQueuePage />
                </ProtectedRoute>
              } />
              <Route path="/appeal" element={
                <ProtectedRoute allowedRoles={ATHLETE_GUARDIAN}>
                  <AppealSubmissionPage />
                </ProtectedRoute>
              } />
              <Route path="/notifications" element={
                <ProtectedRoute allowedRoles={ATHLETE_GUARDIAN.concat(ADJUDICATOR)}>
                  <GuardianNotificationPage />
                </ProtectedRoute>
              } />
              <Route path="/freeze/:did" element={
                <ProtectedRoute allowedRoles={REGISTRAR}>
                  <DecisiveSignalFreezePage />
                </ProtectedRoute>
              } />
              <Route path="/decide/:caseId" element={
                <ProtectedRoute allowedRoles={ADJUDICATOR}>
                  <AdjudicatorDecisionPage />
                </ProtectedRoute>
              } />
              <Route path="/panel-notifications" element={
                <ProtectedRoute allowedRoles={ADJUDICATOR}>
                  <AdjudicatorNotificationPage />
                </ProtectedRoute>
              } />
              <Route path="/registry-docs" element={
                <ProtectedRoute allowedRoles={DHA}>
                  <RegistryApiDocsPage />
                </ProtectedRoute>
              } />
              <Route path="/anchor-audit" element={
                <ProtectedRoute allowedRoles={DHA}>
                  <AnchorAuditViewPage />
                </ProtectedRoute>
              } />
            </Routes>
          </main>

          <footer style={{ background: 'var(--at-brand-primary)', color: 'var(--at-neutral-0)', textAlign: 'center', padding: '12px 0', marginTop: 'auto' }}>
            <div className="container">
              &copy; {new Date().getFullYear()} Radbit Inc. All Rights Reserved.
            </div>
          </footer>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;