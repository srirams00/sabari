import { Briefcase, FolderOpen, Mail, MapPin, Phone, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { ProjectModal } from '../../components/freelancer/ProjectModal';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { freelancerService } from '../../services/freelancerService';
import { getAvailabilityClass } from '../../utils/profileUtils';

export function ClientDiscoverPage() {
  const { categories } = useData();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [skill, setSkill] = useState('');
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProject, setSelectedProject] = useState(null);
  const [contactingId, setContactingId] = useState(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      freelancerService
        .getPublicList({ search, category, skill, page: 1, limit: 50 })
        .then((data) => {
          if (active) setFiltered(data?.items || []);
        })
        .catch(() => {
          if (active) setFiltered([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, category, skill]);

  const handleReset = () => {
    setSearch('');
    setCategory('');
    setSkill('');
    setSearchParams({}, { replace: true });
  };

  const handleDirectContact = async (freelancerId, channel) => {
    setContactingId(`${freelancerId}-${channel}`);
    try {
      const contact = await freelancerService.getContactDetails(freelancerId);
      if (channel === 'email' && contact?.email) {
        window.location.href = `mailto:${contact.email.trim()}`;
      } else if (channel === 'phone' && contact?.phone) {
        const cleanPhone = contact.phone.replace(/[^\d+]/g, '');
        if (cleanPhone) {
          window.location.href = `tel:${cleanPhone}`;
        }
      }
    } catch (err) {
      showToast(err.message || 'Unable to retrieve contact details.', 'error');
    } finally {
      setContactingId(null);
    }
  };

  return (
    <div>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h1 className="panel-title">Discover Freelancers</h1>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Filter professionals, inspect previous projects, and contact them directly.
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
            <RotateCcw size={13} /> Clear Filters
          </button>
        </div>

        <div className="form-grid-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="cd-search">
              Search Name or Role
            </label>
            <input
              id="cd-search"
              type="text"
              className="form-input"
              placeholder="Search freelancers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cd-cat">
              Category
            </label>
            <select
              id="cd-cat"
              className="form-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cd-skill">
              Filter by Skill
            </label>
            <input
              id="cd-skill"
              type="text"
              className="form-input"
              placeholder="e.g. React, Figma..."
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
            />
          </div>
        </div>
      </div>

      <p className="text-secondary" style={{ marginBottom: '16px', fontSize: '0.875rem' }}>
        Showing <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong>{' '}
        matching professionals
      </p>

      {loading ? (
        <p className="text-secondary">Loading freelancers...</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No Freelancers Found"
          description="Try clearing or broadening your search, category, or skill filter."
          actionLabel="Reset Filters"
          onAction={handleReset}
        />
      ) : (
        <div className="freelancer-grid-3">
          {filtered.map((f) => (
            <article key={f.id} className="freelancer-card">
              <div className="freelancer-card-media">
                <ImageWithFallback
                  src={f.avatar || f.coverImage}
                  alt={f.name}
                  fallbackText={f.name}
                />
                <span
                  className={`status-badge freelancer-card-status ${getAvailabilityClass(
                    f.availability
                  )}`}
                >
                  <span className="status-dot" />
                  {f.availability}
                </span>
              </div>

              <div className="freelancer-card-body">
                <div>
                  <span className="freelancer-card-category">{f.category}</span>
                  <h3 className="freelancer-card-name">{f.name}</h3>
                  <p className="freelancer-card-title">{f.title}</p>
                </div>

                <div className="freelancer-card-skills">
                  {(f.skills || []).slice(0, 3).map((sk) => (
                    <span key={sk.id || sk.name} className="skill-tag">
                      {sk.name}
                    </span>
                  ))}
                </div>

                <div className="freelancer-card-meta">
                  <span className="freelancer-card-meta-item">
                    <Briefcase size={14} /> {f.experienceYears} yrs
                  </span>
                  <span className="freelancer-card-meta-item">
                    <MapPin size={14} /> {f.location}
                  </span>
                </div>

                {f.projects?.[0] && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm btn-full"
                    onClick={() =>
                      setSelectedProject({
                        ...f.projects[0],
                        freelancerName: f.name,
                      })
                    }
                  >
                    <FolderOpen size={13} /> Preview Recent Project
                  </button>
                )}

                <div
                  style={{
                    marginTop: 'auto',
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '8px',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={contactingId === `${f.id}-email`}
                    onClick={() => handleDirectContact(f.id, 'email')}
                  >
                    <Mail size={13} /> Email
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={contactingId === `${f.id}-phone`}
                    onClick={() => handleDirectContact(f.id, 'phone')}
                  >
                    <Phone size={13} /> Call
                  </button>
                </div>

                <Link
                  to={`/freelancers/${f.id}`}
                  style={{
                    fontSize: '0.8125rem',
                    textAlign: 'center',
                    textDecoration: 'underline',
                    color: 'var(--text-secondary)',
                  }}
                >
                  View Full Profile &amp; Portfolio →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <ProjectModal
        project={selectedProject}
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
      />
    </div>
  );
}
