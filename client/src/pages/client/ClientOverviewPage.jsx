import { ArrowRight, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { FreelancerCard } from '../../components/freelancer/FreelancerCard';
import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { clientService } from '../../services/clientService';

export function ClientOverviewPage() {
  const { user } = useAuth();
  const { categories } = useData();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    clientService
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

  const clientProfile = dashboard?.profile;
  const preferred = dashboard?.preferredCategories || [];
  const recommended = dashboard?.recommendedFreelancers || [];

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/client/discover?q=${encodeURIComponent(q)}` : '/client/discover');
  };

  return (
    <div>
      <div className="panel">
        <span className="eyebrow">Client Overview</span>
        <h1 style={{ fontSize: '1.85rem', textTransform: 'uppercase', margin: '6px 0 8px' }}>
          Welcome, {clientProfile?.name || user?.name}
        </h1>
        <p className="text-secondary" style={{ marginBottom: '20px', maxWidth: 640 }}>
          Search curated independent professionals, explore their completed
          projects, and reach out directly via email or phone.
        </p>

        <form
          onSubmit={handleSearch}
          style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', maxWidth: 620 }}
        >
          <input
            type="text"
            className="form-input"
            style={{ flex: 1, minWidth: 220 }}
            placeholder="Search freelancers by name, role, or skill..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            <Search size={15} /> Search Talent
          </button>
        </form>
      </div>

      {/* Popular Service Categories */}
      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Popular Service Categories</h2>
          <Link to="/client/discover" className="btn btn-secondary btn-sm">
            Browse All <ArrowRight size={14} />
          </Link>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/client/discover?category=${encodeURIComponent(cat.name)}`}
              className="skill-tag"
              style={{
                padding: '9px 14px',
                backgroundColor: preferred.includes(cat.name)
                  ? 'var(--bg-card)'
                  : 'var(--white)',
              }}
            >
              <strong>{cat.name}</strong>
              <span className="text-secondary">({cat.freelancerCount})</span>
            </Link>
          ))}
        </div>
      </div>

      {/* Recommended Freelancers */}
      <div>
        <div className="panel-header" style={{ paddingLeft: 0, paddingRight: 0 }}>
          <div>
            <h2 className="panel-title">Recommended Freelancers</h2>
            {preferred.length > 0 && (
              <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
                Tailored around your selected categories: {preferred.join(', ')}
              </p>
            )}
          </div>
          <Link to="/client/discover" className="btn btn-outline btn-sm">
            Open Full Directory
          </Link>
        </div>

        {loading ? (
          <p className="text-secondary">Loading recommendations...</p>
        ) : recommended.length === 0 ? (
          <EmptyState
            title="No Freelancers Available Yet"
            description="Registered freelancers will appear here as soon as they join."
          />
        ) : (
          <div className="freelancer-grid-3">
            {recommended.map((freelancer) => (
              <FreelancerCard key={freelancer.id} freelancer={freelancer} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
