// src/app/router.tsx

import React from 'react';
import {
    BrowserRouter,
    Navigate,
    Route,
    Routes,
} from 'react-router-dom';

import GuestRoute from '@/app/routes/GuestRoute';
import PermissionRoute from '@/app/routes/PermissionRoute';
import ProtectedRoute from '@/app/routes/ProtectedRoute';

import AuditLogsPage from '@/pages/AuditLogsPage';
import DashboardLayout from '@/pages/DashboardLayout';
import DashboardPage from '@/pages/DashboardPage';
import ForbiddenPage from '@/pages/ForbiddenPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import LoginPage from '@/pages/LoginPage';
import NotFoundPage from '@/pages/NotFoundPage';
import ProfilePage from '@/pages/ProfilePage';
import RegisterPage from '@/pages/RegisterPage';
import ResetPasswordPage from '@/pages/ResetPasswordPage';
import RolesPage from '@/pages/RolesPage';
import SecurityPage from '@/pages/SecurityPage';
import UsersPage from '@/pages/UsersPage';
import VerifyEmailPage from '@/pages/VerifyEmailPage';

const AppRouter: React.FC = () => {
    return (
        <BrowserRouter>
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
                    </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
            </Routes>
        </BrowserRouter>
    );
};

export default AppRouter;
