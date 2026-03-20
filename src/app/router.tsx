import React, { Suspense, lazy } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';

import { useTranslation } from 'react-i18next';

import AppBootScreen from '@/components/feedback/AppBootScreen';
import GuestRoute from '@/app/routes/GuestRoute';
import PermissionRoute from '@/app/routes/PermissionRoute';
import ProtectedRoute from '@/app/routes/ProtectedRoute';
import CapabilityRoute from '@/app/routes/CapabilityRoute';

const DashboardLayout = lazy(() => import('@/pages/DashboardLayout'));
const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const ForbiddenPage = lazy(() => import('@/pages/ForbiddenPage'));
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage'));
const LoginPage = lazy(() => import('@/pages/LoginPage'));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'));
const RegisterPage = lazy(() => import('@/pages/RegisterPage'));
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'));
const RolesPage = lazy(() => import('@/pages/RolesPage'));
const SecurityPage = lazy(() => import('@/pages/SecurityPage'));
const UsersPage = lazy(() => import('@/pages/UsersPage'));
const VerifyEmailPage = lazy(() => import('@/pages/VerifyEmailPage'));
const AuditLogsPage = lazy(() => import('@/pages/AuditLogsPage'));
const PoliciesPage = lazy(() => import('@/pages/PoliciesPage'));
const ServiceAccountsPage = lazy(() => import('@/pages/ServiceAccountsPage'));

const AppRouter: React.FC = () => {
  const { t } = useTranslation('common');

  return (
    <BrowserRouter>
      <Suspense fallback={<AppBootScreen message={t('common.loadingModule')} />}>
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          <Route element={<GuestRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="forbidden" element={<ForbiddenPage />} />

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
