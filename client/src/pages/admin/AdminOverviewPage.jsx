import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ProjectModal } from '../../components/freelancer/ProjectModal';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';
import { formatDateShort, getAccountStatusClass } from '../../utils/profileUtils';

export function AdminOverviewPage() {
  const { showToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);

  useEffect(() => {
    let active = true;
    adminService
      .getDashboardStats()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Unable to load dashboard stats.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  if (loading) {
    return <p className="text-secondary">Loading platform analytics...</p>;
  }

  if (!stats) return null;

  return (
    <div>
      <div className="panel-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <div>
          <span className="eyebrow">Platform Analytics</span>
          <h1 style={{ fontSize: '1.75rem', textTransform: 'uppercase', marginTop: '4px' }}>
            Admin Dashboard Overview
          </h1>
        </div>
      </div>

      <div className="stats-grid stats-grid-3">
        <div className="stat-card">
          <span className="eyebrow">Total Freelancers</span>
          <div className="stat-card-value">{stats.totalFreelancers}</div>
          <Link
            to="/admin/freelancers"
            style={{ fontSize: '0.8125rem', textDecoration: 'underline' }}
          >
            Manage freelancers →
          </Link>
        </div>

        <div className="stat-card">
          <span className="eyebrow">Total Clients</span>
          <div className="stat-card-value">{stats.totalClients}</div>
          <Link
            to="/admin/clients"
            style={{ fontSize: '0.8125rem', textDecoration: 'underline' }}
          >
            Manage clients →
          </Link>
        </div>

        <div className="stat-card">
          <span className="eyebrow">Portfolio Projects</span>
          <div className="stat-card-value">{stats.totalProjects}</div>
          <Link
            to="/admin/portfolios"
            style={{ fontSize: '0.8125rem', textDecoration: 'underline' }}
          >
            Review portfolios →
          </Link>
        </div>

        <div className="stat-card">
          <span className="eyebrow">Service Categories</span>
          <div className="stat-card-value">{stats.totalCategories}</div>
          <Link
            to="/admin/categories"
            style={{ fontSize: '0.8125rem', textDecoration: 'underline' }}
          >
            Manage categories →
          </Link>
        </div>

        <div className="stat-card">
          <span className="eyebrow">Active Freelancers</span>
          <div className="stat-card-value">{stats.activeFreelancers}</div>
          <span className="text-secondary" style={{ fontSize: '0.8125rem' }}>
            Visible in public directory
          </span>
        </div>

        <div className="stat-card">
          <span className="eyebrow">Blocked Accounts</span>
          <div className="stat-card-value" style={{ color: 'var(--danger)' }}>
            {stats.blockedAccounts}
          </div>
          <span className="text-secondary" style={{ fontSize: '0.8125rem' }}>
            Freelancers &amp; clients combined
          </span>
        </div>
      </div>

      <div className="editorial-two-col">
        {/* Recently Registered Users */}
        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2 className="panel-title">Recently Registered Users</h2>
          </div>

          {stats.recentUsers?.length === 0 ? (
            <p className="text-secondary">No users registered yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentUsers.map((u) => (
                    <tr key={`${u.role}-${u.id}`}>
                      <td>
                        <strong>{u.name}</strong>
                        <div className="text-secondary" style={{ fontSize: '0.75rem' }}>
                          {u.email}
                        </div>
                      </td>
                      <td>{u.role}</td>
                      <td>{formatDateShort(u.joinedAt)}</td>
                      <td>
                        <span className={`status-badge ${getAccountStatusClass(u.status)}`}>
                          {u.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recently Uploaded Portfolio Projects */}
        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2 className="panel-title">Recent Portfolio Projects</h2>
            <Link to="/admin/portfolios" className="btn btn-secondary btn-sm">
              View All
            </Link>
          </div>

          {stats.recentProjects?.length === 0 ? (
            <p className="text-secondary">No portfolio projects uploaded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {stats.recentProjects.map((proj) => (
                <div
                  key={proj.id}
                  style={{
                    padding: '14px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-main)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <div>
                    <span className="eyebrow">{proj.category}</span>
                    <div style={{ fontWeight: 600 }}>{proj.title}</div>
                    <div className="text-secondary" style={{ fontSize: '0.8125rem' }}>
                      By {proj.freelancerName}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setSelectedProject(proj)}
                  >
                    Inspect
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ProjectModal
        project={selectedProject}
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
