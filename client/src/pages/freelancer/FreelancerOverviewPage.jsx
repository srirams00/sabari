import { ArrowRight, ExternalLink, FolderPlus, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { freelancerService } from '../../services/freelancerService';
import { getAvailabilityClass } from '../../utils/profileUtils';

export function FreelancerOverviewPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    freelancerService
      .getMyDashboard()
      .then((data) => {
        if (active) setDashboard(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <p className="text-secondary">Loading dashboard overview...</p>;
  }

  const profile = dashboard?.profile;
  if (!profile) return null;

  const completion = dashboard.profileCompletion ?? 0;
  const projectCount = dashboard.projectCount ?? 0;
  const skillCount = dashboard.skillCount ?? 0;

  return (
    <div>
      <div className="panel-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
        <div>
          <span className="eyebrow">Welcome Back</span>
          <h1 style={{ fontSize: '1.75rem', textTransform: 'uppercase', marginTop: '4px' }}>
            {profile.name}
          </h1>
        </div>
        <Link
          to={`/freelancers/${profile.id}`}
          className="btn btn-outline btn-sm"
        >
          View Public Profile <ExternalLink size={14} />
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="eyebrow">Portfolio Projects</span>
          <div className="stat-card-value">{projectCount}</div>
          <Link
            to="/freelancer/portfolio"
            style={{ fontSize: '0.8125rem', textDecoration: 'underline' }}
          >
            Manage projects →
          </Link>
        </div>

        <div className="stat-card">
          <span className="eyebrow">Listed Skills</span>
          <div className="stat-card-value">{skillCount}</div>
          <Link
            to="/freelancer/skills"
            style={{ fontSize: '0.8125rem', textDecoration: 'underline' }}
          >
            Update skills →
          </Link>
        </div>

        <div className="stat-card">
          <span className="eyebrow">Profile Completion</span>
          <div className="stat-card-value">{completion}%</div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${completion}%` }} />
          </div>
        </div>

        <div className="stat-card">
          <span className="eyebrow">Availability</span>
          <div style={{ marginTop: '4px' }}>
            <span
              className={`status-badge ${getAvailabilityClass(profile.availability)}`}
            >
              <span className="status-dot" />
              {profile.availability}
            </span>
          </div>
          <Link
            to="/freelancer/profile"
            style={{ fontSize: '0.8125rem', textDecoration: 'underline', marginTop: '4px' }}
          >
            Change status →
          </Link>
        </div>
      </div>

      <div className="editorial-two-col">
        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2 className="panel-title">Profile Snapshot</h2>
            <Link to="/freelancer/profile" className="btn btn-secondary btn-sm">
              Edit Profile
            </Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem' }}>
            <div>
              <span className="eyebrow">Designation:</span>{' '}
              <strong>{profile.title}</strong>
            </div>
            <div>
              <span className="eyebrow">Category:</span> {profile.category}
            </div>
            <div>
              <span className="eyebrow">Experience:</span> {profile.experienceYears} years
            </div>
            <div>
              <span className="eyebrow">Location:</span> {profile.location}
            </div>
            <div>
              <span className="eyebrow">Contact:</span> {profile.email} • {profile.phone}
            </div>
          </div>
        </div>

        <div className="panel" style={{ marginBottom: 0 }}>
          <div className="panel-header">
            <h2 className="panel-title">Quick Actions</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Link to="/freelancer/portfolio" className="btn btn-primary btn-full">
              <FolderPlus size={15} /> Add New Portfolio Project
            </Link>
            <Link to="/freelancer/skills" className="btn btn-outline btn-full">
              <Sparkles size={15} /> Add or Edit Skills
            </Link>
            <Link to="/discover" className="btn btn-secondary btn-full">
              See Yourself in Talent Directory <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
