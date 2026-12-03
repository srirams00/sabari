import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const LOGIN_ROUTE_BY_ROLE = {
  freelancer: '/login/freelancer',
  client: '/login/client',
  admin: '/login/admin',
};

const DASHBOARD_BY_ROLE = {
  freelancer: '/freelancer/overview',
  client: '/client/overview',
  admin: '/admin/dashboard',
};

export function ProtectedRoute({ allowedRole, children }) {
  const { user, authLoading } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="container section-pad" style={{ textAlign: 'center' }}>
        <span className="eyebrow">Verifying Session...</span>
      </div>
    );
  }

  if (!user) {
    const loginPath = LOGIN_ROUTE_BY_ROLE[allowedRole] || '/login/client';
    return <Navigate to={loginPath} state={{ from: location.pathname }} replace />;
  }

  // Prevent navigation between unauthorized role dashboards
  if (user.role !== allowedRole) {
    return <Navigate to={DASHBOARD_BY_ROLE[user.role] || '/'} replace />;
  }

  return children;
}
