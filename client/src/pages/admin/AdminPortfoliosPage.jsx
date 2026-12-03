import { Eye, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { ProjectModal } from '../../components/freelancer/ProjectModal';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { adminService } from '../../services/adminService';
import { formatDateShort } from '../../utils/profileUtils';

export function AdminPortfoliosPage() {
  const { categories, refreshData } = useData();
  const { showToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [viewProject, setViewProject] = useState(null);
  const [removeTarget, setRemoveTarget] = useState(null);

  const loadPortfolios = useCallback(async () => {
    setLoading(true);
    try {
      const list = await adminService.getAllPortfolios({
        search,
        category: categoryFilter,
      });
      setProjects(list);
    } catch (err) {
      showToast(err.message || 'Unable to load portfolios.', 'error');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPortfolios();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadPortfolios]);

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    try {
      await adminService.deletePortfolio(removeTarget.id);
      setProjects((prev) => prev.filter((p) => p.id !== removeTarget.id));
      refreshData();
      showToast(`Project "${removeTarget.title}" removed.`);
      setRemoveTarget(null);
    } catch (err) {
      showToast(err.message || 'Unable to remove project.', 'error');
    }
  };

  return (
    <div>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h1 className="panel-title">Manage Portfolios ({projects.length})</h1>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Audit all uploaded portfolio work and remove inappropriate or fake entries.
            </p>
          </div>
        </div>

        <div
          className="form-grid-2"
          style={{
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            marginBottom: '20px',
          }}
        >
          <input
            type="text"
            className="form-input"
            placeholder="Search by project title or freelancer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="form-select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.name}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-secondary">Loading portfolio projects...</p>
        ) : projects.length === 0 ? (
          <EmptyState
            title="No Portfolio Projects Match"
            description="Adjust your search query or category filter."
          />
        ) : (
          <div className="portfolio-grid">
            {projects.map((proj) => (
              <article key={proj.id} className="portfolio-card">
                <div className="portfolio-card-img">
                  <ImageWithFallback
                    src={proj.image}
                    alt={proj.title}
                    fallbackText={proj.title}
                  />
                </div>
                <div className="portfolio-card-body">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span className="eyebrow">{proj.category}</span>
                    {proj.completionDate && (
                      <span className="text-secondary" style={{ fontSize: '0.75rem' }}>
                        {formatDateShort(proj.completionDate)}
                      </span>
                    )}
                  </div>
                  <h3 style={{ fontSize: '1.05rem' }}>{proj.title}</h3>
                  <p className="text-secondary" style={{ fontSize: '0.8125rem' }}>
                    Freelancer: <strong>{proj.freelancerName}</strong>
                  </p>
                  <p
                    className="text-secondary"
                    style={{
                      fontSize: '0.875rem',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {proj.description}
                  </p>
                  <div
                    style={{
                      marginTop: 'auto',
                      paddingTop: '12px',
                      borderTop: '1px solid var(--border-color)',
                      display: 'flex',
                      gap: '8px',
                    }}
                  >
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setViewProject(proj)}
                    >
                      <Eye size={13} /> View Details
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => setRemoveTarget(proj)}
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <ProjectModal
        project={viewProject}
        isOpen={Boolean(viewProject)}
        onClose={() => setViewProject(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(removeTarget)}
        title="Remove Portfolio Project"
        message={`Remove "${removeTarget?.title}" by ${removeTarget?.freelancerName}? This action cannot be undone.`}
        confirmLabel="Remove Project"
        onConfirm={handleConfirmRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
