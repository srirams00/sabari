import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminCategoriesPage } from '../pages/admin/AdminCategoriesPage';
import { AdminClientsPage } from '../pages/admin/AdminClientsPage';
import { AdminContactMessagesPage } from '../pages/admin/AdminContactMessagesPage';
import { AdminDashboardLayout } from '../pages/admin/AdminDashboardLayout';
import { AdminFreelancersPage } from '../pages/admin/AdminFreelancersPage';
import { AdminOverviewPage } from '../pages/admin/AdminOverviewPage';
import { AdminPortfoliosPage } from '../pages/admin/AdminPortfoliosPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';
import { AdminLoginPage } from '../pages/auth/AdminLoginPage';
import { ClientLoginPage } from '../pages/auth/ClientLoginPage';
import { ClientRegisterPage } from '../pages/auth/ClientRegisterPage';
import { FreelancerLoginPage } from '../pages/auth/FreelancerLoginPage';
import { FreelancerRegisterPage } from '../pages/auth/FreelancerRegisterPage';
import { ClientDashboardLayout } from '../pages/client/ClientDashboardLayout';
import { ClientDiscoverPage } from '../pages/client/ClientDiscoverPage';
import { ClientOverviewPage } from '../pages/client/ClientOverviewPage';
import { ClientProfilePage } from '../pages/client/ClientProfilePage';
import { ClientSettingsPage } from '../pages/client/ClientSettingsPage';
import { FreelancerDashboardLayout } from '../pages/freelancer/FreelancerDashboardLayout';
import { FreelancerOverviewPage } from '../pages/freelancer/FreelancerOverviewPage';
import { FreelancerPortfolioPage } from '../pages/freelancer/FreelancerPortfolioPage';
import { FreelancerProfileEditPage } from '../pages/freelancer/FreelancerProfileEditPage';
import { FreelancerSettingsPage } from '../pages/freelancer/FreelancerSettingsPage';
import { FreelancerSkillsPage } from '../pages/freelancer/FreelancerSkillsPage';
import { AboutPage } from '../pages/public/AboutPage';
import { CategoriesPage } from '../pages/public/CategoriesPage';
import { ContactPage } from '../pages/public/ContactPage';
import { DiscoverPage } from '../pages/public/DiscoverPage';
import { FreelancerProfilePage } from '../pages/public/FreelancerProfilePage';
import { HomePage } from '../pages/public/HomePage';
import { NotFoundPage } from '../pages/public/NotFoundPage';
import { ProtectedRoute } from './ProtectedRoute';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, search]);
  return null;
}

export function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public & Auth Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/freelancers/:id" element={<FreelancerProfilePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />

          <Route path="/register/freelancer" element={<FreelancerRegisterPage />} />
          <Route path="/login/freelancer" element={<FreelancerLoginPage />} />
          <Route path="/register/client" element={<ClientRegisterPage />} />
          <Route path="/login/client" element={<ClientLoginPage />} />
          <Route path="/login/admin" element={<AdminLoginPage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>

        {/* Freelancer Protected Dashboard */}
        <Route
          path="/freelancer"
          element={
            <ProtectedRoute allowedRole="freelancer">
              <FreelancerDashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<FreelancerOverviewPage />} />
          <Route path="profile" element={<FreelancerProfileEditPage />} />
          <Route path="skills" element={<FreelancerSkillsPage />} />
          <Route path="portfolio" element={<FreelancerPortfolioPage />} />
          <Route path="settings" element={<FreelancerSettingsPage />} />
        </Route>

        {/* Client Protected Dashboard */}
        <Route
          path="/client"
          element={
            <ProtectedRoute allowedRole="client">
              <ClientDashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<ClientOverviewPage />} />
          <Route path="discover" element={<ClientDiscoverPage />} />
          <Route path="profile" element={<ClientProfilePage />} />
          <Route path="settings" element={<ClientSettingsPage />} />
        </Route>

        {/* Admin Protected Dashboard */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminDashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminOverviewPage />} />
          <Route path="freelancers" element={<AdminFreelancersPage />} />
          <Route path="clients" element={<AdminClientsPage />} />
          <Route path="portfolios" element={<AdminPortfoliosPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="messages" element={<AdminContactMessagesPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
      </Routes>
    </>
  );
}
