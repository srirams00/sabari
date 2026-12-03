import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FolderSearch,
  Mail,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { FreelancerCard } from '../../components/freelancer/FreelancerCard';
import { useData } from '../../hooks/useData';
import { freelancerService } from '../../services/freelancerService';

export function HomePage() {
  const { publicFreelancers, totalPublicFreelancers, categories } = useData();
  const [featuredFreelancers, setFeaturedFreelancers] = useState([]);
  const [loadingFeatured, setLoadingFeatured] = useState(true);

  useEffect(() => {
    let active = true;
    freelancerService
      .getFeatured(6)
      .then((items) => {
        if (active) setFeaturedFreelancers(items);
      })
      .catch(() => {
        if (active) setFeaturedFreelancers(publicFreelancers.slice(0, 6));
      })
      .finally(() => {
        if (active) setLoadingFeatured(false);
      });
    return () => {
      active = false;
    };
  }, [publicFreelancers]);

  const totalProjects = publicFreelancers.reduce(
    (sum, f) => sum + (f.projects?.length || 0),
    0
  );

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">Curated Independent Talent</span>
            <h1 className="editorial-uppercase hero-headline">
              DISCOVER TALENT. CONNECT DIRECTLY.
            </h1>
            <p className="hero-subtitle">
              Find skilled freelancers, explore their previous work and connect
              directly with the right professionals for your next project.
            </p>
            <div className="hero-actions">
              <Link to="/discover" className="btn btn-primary">
                Discover Freelancers <ArrowRight size={15} />
              </Link>
              <Link to="/register/freelancer" className="btn btn-outline">
                Join as a Freelancer
              </Link>
            </div>

            <div className="hero-metrics">
              <div>
                <div className="hero-metric-value">{totalPublicFreelancers}</div>
                <div className="hero-metric-label">Active Professionals</div>
              </div>
              <div>
                <div className="hero-metric-value">{totalProjects}</div>
                <div className="hero-metric-label">Portfolio Case Studies</div>
              </div>
              <div>
                <div className="hero-metric-value">0%</div>
                <div className="hero-metric-label">Platform Commission</div>
              </div>
            </div>
          </div>

          <div className="hero-media-frame">
            <div className="hero-media-grid">
              <div className="hero-img-tall">
                <ImageWithFallback
                  src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80"
                  alt="Creative studio workspace and independent professionals"
                  fallbackText="Studio"
                  lazy={false}
                />
              </div>
              <div className="hero-img-stack">
                <div className="hero-img-small">
                  <ImageWithFallback
                    src="https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=700&q=80"
                    alt="Minimalist digital design workstation"
                    fallbackText="Work"
                    lazy={false}
                  />
                </div>
                <div className="hero-img-caption">
                  <span className="eyebrow" style={{ color: 'var(--accent)' }}>
                    Direct Connection
                  </span>
                  <p style={{ fontSize: '0.875rem', color: '#E3E0DB', marginTop: '8px' }}>
                    No bidding wars. No platform fees. Reach talent straight via
                    email or phone.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Categories */}
      <section className="section-pad">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Explore By Discipline</span>
              <h2 className="section-title" style={{ marginTop: '8px' }}>
                Popular Categories
              </h2>
            </div>
            <Link to="/categories" className="btn btn-secondary btn-sm">
              View All Categories <ArrowRight size={14} />
            </Link>
          </div>

          <div className="categories-grid">
            {categories.slice(0, 10).map((cat, index) => (
              <Link
                key={cat.id}
                to={`/discover?category=${encodeURIComponent(cat.name)}`}
                className="category-tile"
              >
                <div className="category-tile-top">
                  <span className="eyebrow">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <ArrowRight size={15} />
                </div>
                <div>
                  <h3 className="category-tile-name">{cat.name}</h3>
                  <p className="category-tile-count">
                    {cat.freelancerCount}{' '}
                    {cat.freelancerCount === 1 ? 'freelancer' : 'freelancers'}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <hr className="divider-h" />

      {/* Featured Freelancers */}
      <section className="section-pad">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Selected Portfolios</span>
              <h2 className="section-title" style={{ marginTop: '8px' }}>
                Featured Freelancers
              </h2>
            </div>
            <Link to="/discover" className="btn btn-outline btn-sm">
              Explore Directory <ArrowRight size={14} />
            </Link>
          </div>

          {loadingFeatured ? (
            <p className="text-secondary">Loading featured professionals...</p>
          ) : featuredFreelancers.length === 0 ? (
            <EmptyState
              title="No Freelancers Listed Yet"
              description="Freelancers who register and build their portfolios will appear here automatically."
            />
          ) : (
            <div className="freelancer-grid-3">
              {featuredFreelancers.map((freelancer) => (
                <FreelancerCard key={freelancer.id} freelancer={freelancer} />
              ))}
            </div>
          )}
        </div>
      </section>

      <hr className="divider-h" />

      {/* How It Works */}
      <section className="section-pad">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Simple Three-Step Process</span>
              <h2 className="section-title" style={{ marginTop: '8px' }}>
                How FreelanceConnect Works
              </h2>
            </div>
          </div>

          <div className="steps-grid">
            <div className="step-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="step-number">01</span>
                <Compass size={22} color="var(--text-secondary)" />
              </div>
              <h3 className="step-title">Discover Skilled Freelancers</h3>
              <p className="text-secondary" style={{ fontSize: '0.9375rem' }}>
                Filter independent specialists by discipline, core skills, years
                of experience, location, and live availability status.
              </p>
            </div>

            <div className="step-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="step-number">02</span>
                <FolderSearch size={22} color="var(--text-secondary)" />
              </div>
              <h3 className="step-title">Explore Skills & Previous Work</h3>
              <p className="text-secondary" style={{ fontSize: '0.9375rem' }}>
                Review detailed portfolio case studies, technologies used,
                proficiency levels, and services offered before reaching out.
              </p>
            </div>

            <div className="step-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="step-number">03</span>
                <PhoneCall size={22} color="var(--text-secondary)" />
              </div>
              <h3 className="step-title">Contact Directly via Email or Phone</h3>
              <p className="text-secondary" style={{ fontSize: '0.9375rem' }}>
                Sign in with your client account to unlock verified email and phone
                links and start a direct conversation on your own terms.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose FreelanceConnect */}
      <section className="section-pad" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Built For Clarity</span>
              <h2 className="section-title" style={{ marginTop: '8px' }}>
                Why Choose FreelanceConnect
              </h2>
            </div>
          </div>

          <div className="benefits-grid">
            <div className="benefit-card">
              <Mail size={20} color="var(--dark-brown)" />
              <h3 style={{ fontSize: '1rem', textTransform: 'uppercase' }}>
                Direct Outreach
              </h3>
              <p className="text-secondary" style={{ fontSize: '0.875rem' }}>
                Communicate directly with talent over email or phone without
                forced chat rooms or algorithmic interference.
              </p>
            </div>

            <div className="benefit-card">
              <Sparkles size={20} color="var(--dark-brown)" />
              <h3 style={{ fontSize: '1rem', textTransform: 'uppercase' }}>
                Portfolio First
              </h3>
              <p className="text-secondary" style={{ fontSize: '0.875rem' }}>
                Every profile highlights tangible project outcomes, tools, and
                real case studies instead of race-to-the-bottom bids.
              </p>
            </div>

            <div className="benefit-card">
              <ShieldCheck size={20} color="var(--dark-brown)" />
              <h3 style={{ fontSize: '1rem', textTransform: 'uppercase' }}>
                Curated Profiles
              </h3>
              <p className="text-secondary" style={{ fontSize: '0.875rem' }}>
                Structured skills, clear experience levels, and moderated
                portfolios keep discovery focused and trustworthy.
              </p>
            </div>

            <div className="benefit-card">
              <CheckCircle2 size={20} color="var(--dark-brown)" />
              <h3 style={{ fontSize: '1rem', textTransform: 'uppercase' }}>
                Zero Fees
              </h3>
              <p className="text-secondary" style={{ fontSize: '0.875rem' }}>
                FreelanceConnect is purely a discovery directory — zero booking
                markups, subscriptions, or payment deductions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Join as a Freelancer CTA */}
      <section className="section-pad" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="cta-banner">
            <div>
              <span className="eyebrow" style={{ color: 'var(--accent)' }}>
                For Independent Professionals
              </span>
              <h2 style={{ marginTop: '8px' }}>
                Showcase Your Craft To Serious Clients
              </h2>
              <p>
                Create your editorial profile, publish your best portfolio
                projects, and let clients reach you directly without platform
                middlemen.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <Link to="/register/freelancer" className="btn btn-accent">
                <Users size={15} /> Join as a Freelancer
              </Link>
              <Link
                to="/about"
                className="btn btn-outline"
                style={{ borderColor: 'var(--white)', color: 'var(--white)' }}
              >
                Learn More
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
