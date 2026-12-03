import { SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { DiscoverFilterPanel } from '../../components/freelancer/DiscoverFilterPanel';
import { FreelancerCard } from '../../components/freelancer/FreelancerCard';
import { useData } from '../../hooks/useData';
import { freelancerService } from '../../services/freelancerService';

const EMPTY_FILTERS = {
  search: '',
  category: '',
  skill: '',
  experience: '',
  location: '',
  availability: '',
};

export function DiscoverPage() {
  const { publicFreelancers, categories } = useData();
  const [searchParams, setSearchParams] = useSearchParams();

  const [localFilters, setLocalFilters] = useState(EMPTY_FILTERS);
  const filters = useMemo(
    () => ({
      ...localFilters,
      category: searchParams.get('category') || localFilters.category,
      search: localFilters.search || searchParams.get('q') || '',
    }),
    [localFilters, searchParams]
  );

  const [sortBy, setSortBy] = useState('recent');
  const [page, setPage] = useState(1);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [results, setResults] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 0 });
  const [loading, setLoading] = useState(true);

  const locations = useMemo(() => {
    const set = new Set(
      publicFreelancers.map((f) => f.location).filter(Boolean)
    );
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [publicFreelancers]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      freelancerService
        .getPublicList({
          search: filters.search,
          category: filters.category,
          skill: filters.skill,
          experience: filters.experience,
          location: filters.location,
          availability: filters.availability,
          sort: sortBy,
          page,
          limit: 12,
        })
        .then((data) => {
          if (!active) return;
          setResults(data?.items || []);
          setPagination(
            data?.pagination || { total: 0, page: 1, limit: 12, totalPages: 0 }
          );
        })
        .catch(() => {
          if (!active) return;
          setResults([]);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters, sortBy, page]);

  const handleFilterChange = (field, value) => {
    setPage(1);
    if (field === 'category') {
      const nextParams = new URLSearchParams(searchParams);
      if (value) nextParams.set('category', value);
      else nextParams.delete('category');
      setSearchParams(nextParams, { replace: true });
    }
    if (field === 'search' && searchParams.has('q')) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('q');
      setSearchParams(nextParams, { replace: true });
    }
    setLocalFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearFilters = () => {
    setPage(1);
    setLocalFilters(EMPTY_FILTERS);
    setSearchParams({}, { replace: true });
  };

  return (
    <div>
      <section className="discover-hero-header">
        <div className="container">
          <span className="eyebrow">Talent Directory</span>
          <h1 className="editorial-uppercase">
            FIND THE RIGHT TALENT FOR YOUR NEXT PROJECT.
          </h1>
        </div>
      </section>

      <div className="container discover-layout">
        {/* Desktop Sidebar */}
        <aside className="filter-sidebar" aria-label="Freelancer filters">
          <DiscoverFilterPanel
            filters={filters}
            onChange={handleFilterChange}
            onClear={handleClearFilters}
            categories={categories}
            locations={locations}
          />
        </aside>

        {/* Mobile Filter Drawer */}
        {mobileDrawerOpen && (
          <div
            className="mobile-filter-drawer-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMobileDrawerOpen(false);
            }}
          >
            <div className="mobile-filter-drawer">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span className="eyebrow" style={{ color: 'var(--text-primary)' }}>
                  Filters
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close filter drawer"
                >
                  <X size={20} />
                </button>
              </div>
              <DiscoverFilterPanel
                filters={filters}
                onChange={handleFilterChange}
                onClear={handleClearFilters}
                categories={categories}
                locations={locations}
              />
              <button
                type="button"
                className="btn btn-primary btn-full"
                onClick={() => setMobileDrawerOpen(false)}
              >
                Show {pagination.total} Results
              </button>
            </div>
          </div>
        )}

        {/* Results Area */}
        <div className="discover-main">
          <div className="discover-toolbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                type="button"
                className="btn btn-outline btn-sm mobile-filter-btn"
                onClick={() => setMobileDrawerOpen(true)}
              >
                <SlidersHorizontal size={14} /> Filters
              </button>
              <span className="text-secondary" style={{ fontSize: '0.875rem' }}>
                Showing{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{pagination.total}</strong>{' '}
                {pagination.total === 1 ? 'freelancer' : 'freelancers'}
                {filters.category ? ` in ${filters.category}` : ''}
              </span>
            </div>

            <div className="discover-toolbar-actions">
              <label
                htmlFor="sort-freelancers"
                className="eyebrow"
                style={{ whiteSpace: 'nowrap' }}
              >
                Sort by
              </label>
              <select
                id="sort-freelancers"
                className="form-select"
                style={{ width: 'auto', padding: '8px 12px', fontSize: '0.85rem' }}
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
              >
                <option value="recent">Recently Joined</option>
                <option value="experienced">Most Experienced</option>
                <option value="name-az">Name A–Z</option>
                <option value="available">Available Freelancers</option>
              </select>
            </div>
          </div>

          {loading ? (
            <p className="text-secondary">Searching freelancer directory...</p>
          ) : results.length === 0 ? (
            <EmptyState
              title="No Matching Freelancers"
              description="No professionals match your current filter combination. Try broadening your skills, category, or availability criteria."
              actionLabel="Clear All Filters"
              onAction={handleClearFilters}
            />
          ) : (
            <>
              <div className="freelancer-grid-3">
                {results.map((freelancer) => (
                  <FreelancerCard key={freelancer.id} freelancer={freelancer} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: '12px',
                    marginTop: '32px',
                  }}
                >
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <span className="text-secondary" style={{ fontSize: '0.875rem' }}>
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
