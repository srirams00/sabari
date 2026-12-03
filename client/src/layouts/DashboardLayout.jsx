import { Globe, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const LOGIN_REDIRECT = {
  freelancer: '/login/freelancer',
  client: '/login/client',
  admin: '/login/admin',
};

export function DashboardLayout({ roleLabel, navItems, pageTitle }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    const role = user?.role;
    await logout();
    navigate(LOGIN_REDIRECT[role] || '/');
  };

  return (
    <div className="dashboard-shell">
      {sidebarOpen && (
        <div
          className="dashboard-mobile-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="dashboard-sidebar-header">
          <Link to="/" className="brand-logo" style={{ fontSize: '0.95rem' }}>
            <span className="brand-mark" style={{ width: 24, height: 24, fontSize: '0.75rem' }}>
              F<span className="brand-mark-dot">.</span>
            </span>
            <span>FreelanceConnect</span>
          </Link>
          <button
            type="button"
            className="dashboard-mobile-toggle"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="dashboard-role-badge">
          <div className="eyebrow">{roleLabel}</div>
          <div
            style={{
              fontWeight: 600,
              fontSize: '0.9375rem',
              marginTop: '2px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {user?.name}
          </div>
        </div>

        <nav className="dashboard-nav" aria-label={`${roleLabel} navigation`}>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `dashboard-nav-item ${isActive ? 'active' : ''}`
                }
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="dashboard-sidebar-footer">
          <Link
            to="/"
            className="dashboard-nav-item"
            onClick={() => setSidebarOpen(false)}
          >
            <Globe size={17} />
            <span>Public Website</span>
          </Link>
          <button
            type="button"
            className="dashboard-nav-item"
            style={{ color: 'var(--danger)' }}
            onClick={handleLogout}
          >
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              className="dashboard-mobile-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={18} />
            </button>
            <span className="eyebrow" style={{ color: 'var(--text-primary)' }}>
              {pageTitle || roleLabel}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link to="/discover" className="btn btn-secondary btn-sm">
              Browse Talent
            </Link>
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
