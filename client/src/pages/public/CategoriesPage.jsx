import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useData } from '../../hooks/useData';

export function CategoriesPage() {
  const { categories } = useData();

  return (
    <div>
      <section className="discover-hero-header">
        <div className="container">
          <span className="eyebrow">Disciplines & Craft</span>
          <h1 className="editorial-uppercase">BROWSE BY SPECIALIZATION.</h1>
          <p className="text-secondary" style={{ marginTop: '12px', maxWidth: 620 }}>
            Select any discipline below to explore verified freelancer profiles,
            review past portfolio case studies, and connect directly.
          </p>
        </div>
      </section>

      <section className="section-pad">
        <div className="container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
              gap: '20px',
            }}
          >
            {categories.map((cat, idx) => (
              <Link
                key={cat.id}
                to={`/discover?category=${encodeURIComponent(cat.name)}`}
                className="freelancer-card"
                style={{ padding: '28px', gap: '16px' }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span className="eyebrow">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="skill-tag">
                    {cat.freelancerCount}{' '}
                    {cat.freelancerCount === 1 ? 'Profile' : 'Profiles'}
                  </span>
                </div>

                <div>
                  <h2
                    style={{
                      fontSize: '1.25rem',
                      textTransform: 'uppercase',
                      marginBottom: '8px',
                    }}
                  >
                    {cat.name}
                  </h2>
                  <p className="text-secondary" style={{ fontSize: '0.9rem' }}>
                    {cat.description}
                  </p>
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: '14px',
                    borderTop: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                  }}
                >
                  <span>Explore {cat.name}</span>
                  <ArrowRight size={15} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
