import React, { Suspense, lazy } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
} from 'react-router-dom';

import { useTranslation } from 'react-i18next';

import AppBootScreen from '@/components/feedback/AppBootScreen';
import GuestRoute from '@/app/routes/GuestRoute';
import PermissionRoute from '@/app/routes/PermissionRoute';
import ProtectedRoute from '@/app/routes/ProtectedRoute';
import CapabilityRoute from '@/app/routes/CapabilityRoute';
import PublicGuestRoute from '@/app/routes/PublicGuestRoute';
const CandidateRoute = lazy(() => import('@/app/routes/CandidateRoute'));

// ── Admin shell (Kaan Core) ──────────────────────────────────────────────────
const DashboardLayout = lazy(() => import('@/pages/DashboardLayout'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const ForbiddenPage = lazy(() => import('@/pages/ForbiddenPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'));
const RolesPage = lazy(() => import('@/pages/RolesPage'));
const SecurityPage = lazy(() => import('@/pages/SecurityPage'));
const UsersPage = lazy(() => import('@/pages/UsersPage'));
const VerifyEmailPage = lazy(() => import('@/pages/VerifyEmailPage'));
const AuditLogsPage = lazy(() => import('@/pages/AuditLogsPage'));
const PoliciesPage = lazy(() => import('@/pages/PoliciesPage'));
const ServiceAccountsPage = lazy(() => import('@/pages/ServiceAccountsPage'));

// ── Public shell (Job fAInder) ───────────────────────────────────────────────
const AuthShell = lazy(() => import('@/layouts/AuthShell'));
const PublicLayout = lazy(() => import('@/layouts/PublicLayout'));
const LandingPage = lazy(() => import('@/pages/public/LandingPage'));
const LoginPublicPage = lazy(() => import('@/pages/public/LoginPublicPage'));
const RegisterInvitedPage = lazy(() => import('@/pages/public/RegisterInvitedPage'));
const RegisterCompanyPage = lazy(() => import('@/pages/public/RegisterCompanyPage'));
const InicioPage = lazy(() => import('@/pages/public/InicioPage'));
const SearchPage = lazy(() => import('@/pages/public/SearchPage'));
const JobDetailPage = lazy(() => import('@/pages/public/JobDetailPage'));
const RequestedCompanyJobDetailPage = lazy(() => import('@/pages/public/RequestedCompanyJobDetailPage'));
const SavedJobsPage = lazy(() => import('@/pages/public/SavedJobsPage'));
const CandidateProfilePage = lazy(() => import('@/pages/public/CandidateProfilePage'));
const ConfiguracionPage = lazy(() => import('@/pages/public/ConfiguracionPage'));
const CvWizardPage = lazy(() => import('@/pages/public/CvWizardPage'))
const MyProposalsPage = lazy(() => import('@/pages/public/MyProposalsPage'));
const PracticarEntrevistaPage = lazy(() => import('@/pages/public/PracticarEntrevistaPage'));

// ── Empresa shell ────────────────────────────────────────────────────────────
const CompanyRoute = lazy(() => import('@/app/routes/CompanyRoute'));
const CompanyDashboardPage = lazy(() => import('@/pages/empresa/CompanyDashboardPage'));
const CompanyJobsPage = lazy(() => import('@/pages/empresa/CompanyJobsPage'));
const NewJobPage = lazy(() => import('@/pages/empresa/NewJobPage'));
const EditJobPage = lazy(() => import('@/pages/empresa/EditJobPage'));
const CandidatesPage = lazy(() => import('@/pages/empresa/CandidatesPage'));
const CompanyKanbanPage = lazy(() => import('@/pages/empresa/CompanyKanbanPage'));
const CompanyProfilePage = lazy(() => import('@/pages/empresa/CompanyProfilePage'))
const CompanyCvRequestsPage = lazy(() => import('@/pages/empresa/CompanyCvRequestsPage'))
const CompanyInterviewsPage = lazy(() => import('@/pages/empresa/CompanyInterviewsPage'));

// ── Admin Postula pages ───────────────────────────────────────────────────────
const CandidatesAdminPage = lazy(() => import('@/pages/CandidatesAdminPage'))
const CompaniesAdminPage = lazy(() => import('@/pages/CompaniesAdminPage'))
const CatalogJobsAdminPage = lazy(() => import('@/pages/CatalogJobsAdminPage'))
const CompanyJobsAdminPage = lazy(() => import('@/pages/CompanyJobsAdminPage'))
const CvRequestsAdminPage = lazy(() => import('@/pages/CvRequestsAdminPage'))
const ReviewsAdminPage = lazy(() => import('@/pages/ReviewsAdminPage'))

const AppRouter: React.FC = () => {
  const { t } = useTranslation('common');

  return (
    <BrowserRouter>
      <Suspense fallback={<AppBootScreen message={t('common.loadingModule')} />}>
        <Routes>
          {/* Landing page — accesible para todos */}
          <Route path="/" element={<LandingPage />} />

          {/* ── Public shell ── */}
          <Route element={<AuthShell />}>
            <Route element={<PublicGuestRoute />}>
              <Route path="/login" element={<LoginPublicPage />} />
              <Route path="/register" element={<RegisterInvitedPage />} />
              <Route path="/register-company" element={<RegisterCompanyPage />} />
            </Route>
          </Route>

          <Route element={<PublicLayout />}>
            <Route element={<ProtectedRoute />}>
              <Route element={<CandidateRoute />}>
                <Route path="/inicio" element={<InicioPage />} />
                <Route path="/buscar" element={<SearchPage />} />
                <Route path="/vacantes/:id" element={<JobDetailPage />} />
                <Route path="/mis-propuestas/vacantes/:id" element={<RequestedCompanyJobDetailPage />} />
                <Route path="/guardadas" element={<SavedJobsPage />} />
                <Route path="/mi-perfil" element={<CandidateProfilePage />} />
                <Route path="/configuracion" element={<ConfiguracionPage />} />
                <Route path="/crear-cv" element={<CvWizardPage />} />
                <Route path="/mis-propuestas" element={<MyProposalsPage />} />
                <Route path="/practicar-entrevista" element={<PracticarEntrevistaPage />} />
              </Route>

              {/* ── Empresa (company-only routes) ── */}
              <Route element={<CompanyRoute />}>
                <Route path="/empresa/dashboard" element={<CompanyDashboardPage />} />
                <Route path="/empresa/vacantes" element={<CompanyJobsPage />} />
                <Route path="/empresa/vacantes/nueva" element={<NewJobPage />} />
                <Route path="/empresa/vacantes/:id/editar" element={<EditJobPage />} />
                <Route path="/empresa/vacantes/:id/candidatos" element={<CompanyKanbanPage />} />
                <Route path="/empresa/vacantes/:id/sugerencias" element={<CandidatesPage />} />
                <Route path="/empresa/perfil" element={<CompanyProfilePage />} />
                <Route path="/empresa/solicitudes" element={<CompanyCvRequestsPage />} />
                <Route path="/empresa/entrevistas" element={<CompanyInterviewsPage />} />
              </Route>
            </Route>
          </Route>

          {/* ── Admin guest routes (no layout) ── */}
          <Route element={<GuestRoute />}>
            <Route path="/dashboard/login" element={<LoginPage />} />
          </Route>

          {/* ── Auth utility pages — open to all (forgot/reset/verify) ── */}
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />

          {/* ── Admin shell (Kaan Core — no modificar) ── */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="forbidden" element={<ForbiddenPage />} />

              {/* ── Postula admin pages ── */}
              <Route
                element={<PermissionRoute permission="postula.candidates.view" redirectTo="/dashboard/forbidden" />}
              >
                <Route path="candidates" element={<CandidatesAdminPage />} />
              </Route>
              <Route
                element={<PermissionRoute permission="postula.companies.view" redirectTo="/dashboard/forbidden" />}
              >
                <Route path="companies" element={<CompaniesAdminPage />} />
              </Route>
              <Route
                element={<PermissionRoute permission="postula.jobs.view" redirectTo="/dashboard/forbidden" />}
              >
                <Route path="catalog-jobs" element={<CatalogJobsAdminPage />} />
              </Route>
              <Route
                element={<PermissionRoute permission="postula.company_jobs.view" redirectTo="/dashboard/forbidden" />}
              >
                <Route path="company-jobs" element={<CompanyJobsAdminPage />} />
              </Route>
              <Route
                element={<PermissionRoute permission="postula.cv_requests.view" redirectTo="/dashboard/forbidden" />}
              >
                <Route path="cv-requests" element={<CvRequestsAdminPage />} />
              </Route>
              <Route
                element={<PermissionRoute permission="postula.reviews.view" redirectTo="/dashboard/forbidden" />}
              >
                <Route path="reviews" element={<ReviewsAdminPage />} />
              </Route>

              <Route
                element={
                  <PermissionRoute
                    permission="admin.users.manage"
                    redirectTo="/dashboard/forbidden"
                  />
                }
              >
                <Route path="users" element={<UsersPage />} />
              </Route>

              <Route
                element={
                  <PermissionRoute
                    permission="admin.roles.manage"
                    redirectTo="/dashboard/forbidden"
                  />
                }
              >
                <Route path="roles" element={<RolesPage />} />
              </Route>

              <Route
                element={
                  <PermissionRoute
                    permission="admin.audit.view"
                    redirectTo="/dashboard/forbidden"
                  />
                }
              >
                <Route path="audit-logs" element={<AuditLogsPage />} />
              </Route>

              <Route
                element={
                  <PermissionRoute
                    permission="admin.security.view"
                    redirectTo="/dashboard/forbidden"
                  />
                }
              >
                <Route path="security" element={<SecurityPage />} />
              </Route>

              <Route
                element={
                  <CapabilityRoute
                    capability="serviceAccountsEnabled"
                    redirectTo="/dashboard"
                  />
                }
              >
                <Route
                  element={
                    <PermissionRoute
                      permission="admin.service_accounts.manage"
                      redirectTo="/dashboard/forbidden"
                    />
                  }
                >
                  <Route path="service-accounts" element={<ServiceAccountsPage />} />
                </Route>
              </Route>

              <Route
                element={
                  <CapabilityRoute
                    capability="policyCenterEnabled"
                    redirectTo="/dashboard"
                  />
                }
              >
                <Route
                  element={
                    <PermissionRoute
                      permission="admin.policies.view"
                      redirectTo="/dashboard/forbidden"
                    />
                  }
                >
                  <Route path="policies" element={<PoliciesPage />} />
                </Route>
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
};

export default AppRouter;
