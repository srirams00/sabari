import { ChevronDown, LayoutDashboard, LogOut, Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const DASHBOARD_HOME = {
  freelancer: '/freelancer/overview',
  client: '/client/overview',
  admin: '/admin/dashboard',
};

const LOGIN_ROUTE = {
  freelancer: '/login/freelancer',
  client: '/login/client',
  admin: '/login/admin',
};

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loginOpen, setLoginOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setLoginOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = async () => {
    const role = user?.role;
    await logout();
    setMobileOpen(false);
    navigate(LOGIN_ROUTE[role] || '/');
  };

  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'Discover Freelancers', to: '/discover' },
    { label: 'Categories', to: '/categories' },
    { label: 'About', to: '/about' },
    { label: 'Contact', to: '/contact' },
  ];

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand-logo" onClick={() => setMobileOpen(false)}>
          <span className="brand-mark">
            F<span className="brand-mark-dot">.</span>
          </span>
          <span>FreelanceConnect</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <Link
                to={DASHBOARD_HOME[user.role] || '/'}
                className="btn btn-primary btn-sm"
              >
                <LayoutDashboard size={14} />
                Dashboard
              </Link>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleLogout}
              >
                <LogOut size={14} />
                Logout
              </button>
            </>
          ) : (
            <div className="dropdown-wrapper" ref={dropdownRef}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                aria-expanded={loginOpen}
                onClick={() => setLoginOpen((prev) => !prev)}
              >
                Login <ChevronDown size={14} />
              </button>
              {loginOpen && (
                <div className="dropdown-menu" role="menu">
                  <Link
                    to="/login/freelancer"
                    className="dropdown-item"
                    role="menuitem"
                    onClick={() => setLoginOpen(false)}
                  >
                    <span>Freelancer Login</span>
                    <span style={{ color: 'var(--accent)' }}>→</span>
                  </Link>
                  <Link
                    to="/login/client"
                    className="dropdown-item"
                    role="menuitem"
                    onClick={() => setLoginOpen(false)}
                  >
                    <span>Client Login</span>
                    <span style={{ color: 'var(--accent)' }}>→</span>
                  </Link>
                  <Link
                    to="/login/admin"
                    className="dropdown-item"
                    role="menuitem"
                    onClick={() => setLoginOpen(false)}
                  >
                    <span>Admin Login</span>
                    <span style={{ color: 'var(--accent)' }}>→</span>
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-toggle"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="mobile-drawer">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className="mobile-nav-link"
              onClick={() => setMobileOpen(false)}
            >
              <span>{item.label}</span>
              <span>→</span>
            </NavLink>
          ))}

          <div
            style={{
              marginTop: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {user ? (
              <>
                <Link
                  to={DASHBOARD_HOME[user.role] || '/'}
                  className="btn btn-primary btn-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Open {user.role} Dashboard
                </Link>
                <button
                  type="button"
                  className="btn btn-outline btn-full"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <span className="eyebrow" style={{ marginBottom: '4px' }}>
                  Account Portals
                </span>
                <Link
                  to="/login/freelancer"
                  className="btn btn-primary btn-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Freelancer Login
                </Link>
                <Link
                  to="/login/client"
                  className="btn btn-outline btn-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Client Login
                </Link>
                <Link
                  to="/login/admin"
                  className="btn btn-secondary btn-full"
                  onClick={() => setMobileOpen(false)}
                >
                  Admin Login
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
