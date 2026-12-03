import { ArrowRight, Check, Layers, PhoneCall, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <div>
      <section className="discover-hero-header">
        <div className="container">
          <span className="eyebrow">About FreelanceConnect</span>
          <h1 className="editorial-uppercase">
            DIRECT DISCOVERY FOR INDEPENDENT TALENT &amp; CLIENTS.
          </h1>
          <p className="text-secondary" style={{ marginTop: '14px', maxWidth: 680 }}>
            FreelanceConnect is a streamlined talent discovery and direct
            connection platform built so skilled professionals can present their
            craft clearly and clients can reach them without platform middlemen.
          </p>
        </div>
      </section>

      <section className="section-pad">
        <div className="container editorial-two-col">
          <div className="profile-section-box" style={{ marginBottom: 0 }}>
            <span className="eyebrow">Our Purpose</span>
            <h2
              style={{
                fontSize: '1.5rem',
                textTransform: 'uppercase',
                margin: '10px 0 14px',
              }}
            >
              Why We Built This Platform
            </h2>
            <p className="text-secondary" style={{ lineHeight: 1.75 }}>
              Traditional freelance marketplaces force skilled creators into
              high-commission bidding wars and cluttered messaging queues.
              FreelanceConnect replaces noisy marketplaces with a calm, editorial
              directory focused strictly on verified skills, curated portfolios,
              and direct email or telephone outreach.
            </p>
          </div>

          <div className="profile-section-box" style={{ marginBottom: 0 }}>
            <span className="eyebrow">Problems Freelancers Face</span>
            <h2
              style={{
                fontSize: '1.5rem',
                textTransform: 'uppercase',
                margin: '10px 0 14px',
              }}
            >
              No More Commission Cuts Or Bidding Races
            </h2>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                'Unfair 15–20% service fees deducted from hard-earned client invoices.',
                'Price-driven bidding systems that undervalue genuine craftsmanship.',
                'Restrictive communication walls delaying simple project kickoffs.',
                'Scattered portfolios spread across multiple disconnected links.',
              ].map((problem) => (
                <li
                  key={problem}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <span style={{ color: 'var(--accent)', fontWeight: 700 }}>—</span>
                  <span>{problem}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <hr className="divider-h" />

      <section className="section-pad">
        <div className="container editorial-two-col">
          <div className="benefit-card" style={{ padding: '32px' }}>
            <span className="eyebrow">For Independent Creators</span>
            <h2 style={{ fontSize: '1.35rem', textTransform: 'uppercase' }}>
              Benefits For Freelancers
            </h2>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                'Dedicated editorial profile with bio, services, and availability badge.',
                'Structured skills matrix with explicit proficiency levels.',
                'Rich portfolio showcase with project previews and external links.',
                'Direct client inquiries to your own email and phone — zero fees.',
              ].map((item) => (
                <li key={item} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <Check size={15} color="var(--accent)" />
                  <span className="text-secondary">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="benefit-card" style={{ padding: '32px' }}>
            <span className="eyebrow">For Hiring Teams &amp; Founders</span>
            <h2 style={{ fontSize: '1.35rem', textTransform: 'uppercase' }}>
              Benefits For Clients
            </h2>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                'Filter talent accurately by category, skills, experience, and location.',
                'Inspect real portfolio work before initiating outreach.',
                'Instant availability visibility saves time during tight deadlines.',
                'One-click email and phone access after quick client sign-in.',
              ].map((item) => (
                <li key={item} style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <Check size={15} color="var(--accent)" />
                  <span className="text-secondary">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="section-pad" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="steps-grid">
            <div className="step-card">
              <Layers size={22} color="var(--dark-brown)" />
              <h3 className="step-title">Our Mission</h3>
              <p className="text-secondary">
                Empower skilled freelancers to represent their work with dignity
                and connect with clients through transparent, direct channels.
              </p>
            </div>
            <div className="step-card">
              <Shield size={22} color="var(--dark-brown)" />
              <h3 className="step-title">Our Vision</h3>
              <p className="text-secondary">
                Become the most trusted curated directory for specialized
                independent talent across design, engineering, and creative media.
              </p>
            </div>
            <div className="step-card">
              <PhoneCall size={22} color="var(--dark-brown)" />
              <h3 className="step-title">How We Connect</h3>
              <p className="text-secondary">
                Clients browse openly, inspect portfolios, log into their client
                account, and contact chosen professionals straight via email or
                phone.
              </p>
            </div>
          </div>

          <div style={{ marginTop: '36px', display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
            <Link to="/discover" className="btn btn-primary">
              Explore Talent <ArrowRight size={15} />
            </Link>
            <Link to="/contact" className="btn btn-outline">
              Contact Our Team
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
