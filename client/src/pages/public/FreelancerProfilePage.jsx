import {
  ArrowLeft,
  Briefcase,
  Check,
  ExternalLink,
  Globe,
  Lock,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { EmptyState } from '../../components/common/EmptyState';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { ProjectModal } from '../../components/freelancer/ProjectModal';
import { useAuth } from '../../hooks/useAuth';
import { freelancerService } from '../../services/freelancerService';
import { getAvailabilityClass } from '../../utils/profileUtils';

export function FreelancerProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [freelancer, setFreelancer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [contact, setContact] = useState(null);
  const [contactLoading, setContactLoading] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);

  const isClientLoggedIn = user?.role === 'client';

  useEffect(() => {
    let active = true;
    freelancerService
      .getPublicById(id)
      .then((profile) => {
        if (active) setFreelancer(profile);
      })
      .catch(() => {
        if (active) setFreelancer(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    let active = true;
    if (!isClientLoggedIn || !freelancer) {
      return undefined;
    }

    freelancerService
      .getContactDetails(freelancer.id)
      .then((details) => {
        if (active) setContact(details);
      })
      .catch(() => {
        if (active) setContact(null);
      })
      .finally(() => {
        if (active) setContactLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isClientLoggedIn, freelancer]);

  if (loading) {
    return (
      <div className="container section-pad">
        <span className="eyebrow">Loading Freelancer Profile...</span>
      </div>
    );
  }

  if (!freelancer) {
    return (
      <div className="container section-pad">
        <EmptyState
          title="Freelancer Not Found"
          description="This profile may have been removed or is currently unavailable."
          actionLabel="Back to Discover"
          onAction={() => navigate('/discover')}
        />
      </div>
    );
  }

  const handleUnauthenticatedContact = () => {
    navigate('/login/client', { state: { from: location.pathname } });
  };

  const handleSendEmail = () => {
    if (!contact?.email) return;
    const email = contact.email.trim();
    window.location.href = `mailto:${email}`;
  };

  const handleCallNow = () => {
    if (!contact?.phone) return;
    const phone = contact.phone.replace(/[^\d+]/g, '');
    if (!phone) return;
    window.location.href = `tel:${phone}`;
  };

  return (
    <div>
      {/* Cover Banner */}
      <div className="profile-cover">
        <ImageWithFallback
          src={
            freelancer.coverImage ||
            'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80'
          }
          alt={`${freelancer.name} workspace cover`}
          fallbackText={freelancer.category}
          lazy={false}
        />
      </div>

      <div className="container">
        {/* Identity Header */}
        <div className="profile-header-bar">
          <div className="profile-identity">
            <div className="profile-avatar-lg">
              <ImageWithFallback
                src={freelancer.avatar}
                alt={freelancer.name}
                fallbackText={freelancer.name}
                lazy={false}
              />
            </div>
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                  marginBottom: '6px',
                }}
              >
                <span className="eyebrow">{freelancer.category}</span>
                <span
                  className={`status-badge ${getAvailabilityClass(
                    freelancer.availability
                  )}`}
                >
                  <span className="status-dot" />
                  {freelancer.availability}
                </span>
              </div>
              <h1 style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}>
                {freelancer.name}
              </h1>
              <p className="text-secondary" style={{ fontSize: '1.0625rem' }}>
                {freelancer.title}
              </p>
            </div>
          </div>

          <Link to="/discover" className="btn btn-secondary btn-sm">
            <ArrowLeft size={14} /> Back to Directory
          </Link>
        </div>

        {/* Two-Column Content */}
        <div className="profile-content-grid">
          <div>
            {/* About */}
            <section className="profile-section-box">
              <h2 className="profile-section-title">About the Freelancer</h2>
              <p style={{ lineHeight: 1.75, color: 'var(--text-primary)' }}>
                {freelancer.about ||
                  'Independent specialist ready to collaborate directly with clients on focused projects.'}
              </p>

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '20px',
                  marginTop: '20px',
                  paddingTop: '16px',
                  borderTop: '1px solid var(--border-color)',
                  fontSize: '0.875rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Briefcase size={15} />
                  {freelancer.experienceYears}{' '}
                  {Number(freelancer.experienceYears) === 1 ? 'Year' : 'Years'} Experience
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={15} />
                  {freelancer.location}
                </span>
                {freelancer.website && (
                  <a
                    href={freelancer.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: 'var(--text-primary)',
                      textDecoration: 'underline',
                    }}
                  >
                    <Globe size={15} />
                    Personal Website
                    <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </section>

            {/* Skills */}
            <section className="profile-section-box">
              <h2 className="profile-section-title">Skills & Proficiency</h2>
              {freelancer.skills?.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                  {freelancer.skills.map((skill) => (
                    <span
                      key={skill.id || skill.name}
                      className="skill-tag skill-tag-muted"
                      style={{ padding: '7px 12px' }}
                    >
                      <strong style={{ fontWeight: 600 }}>{skill.name}</strong>
                      <span className="text-secondary">• {skill.level}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-secondary">No skills added yet.</p>
              )}
            </section>

            {/* Services Offered */}
            {freelancer.services?.length > 0 && (
              <section className="profile-section-box">
                <h2 className="profile-section-title">Services Offered</h2>
                <ul style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {freelancer.services.map((service, idx) => (
                    <li
                      key={`${service}-${idx}`}
                      style={{ display: 'flex', alignItems: 'center', gap: '10px' }}
                    >
                      <Check size={15} color="var(--accent)" />
                      <span>{service}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Portfolio Section */}
            <section className="profile-section-box">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid var(--border-color)',
                  paddingBottom: '12px',
                  marginBottom: '18px',
                }}
              >
                <h2
                  className="profile-section-title"
                  style={{ borderBottom: 'none', paddingBottom: 0, marginBottom: 0 }}
                >
                  Previous Projects ({freelancer.projects?.length || 0})
                </h2>
              </div>

              {freelancer.projects?.length > 0 ? (
                <div className="portfolio-grid">
                  {freelancer.projects.map((project) => (
                    <article key={project.id} className="portfolio-card">
                      <div className="portfolio-card-img">
                        <ImageWithFallback
                          src={project.image}
                          alt={project.title}
                          fallbackText={project.title}
                        />
                      </div>
                      <div className="portfolio-card-body">
                        <span className="eyebrow">{project.category}</span>
                        <h3 style={{ fontSize: '1.05rem' }}>{project.title}</h3>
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
                          {project.description}
                        </p>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {(project.skills || []).slice(0, 3).map((tech, idx) => (
                            <span key={`${tech}-${idx}`} className="skill-tag">
                              {tech}
                            </span>
                          ))}
                        </div>

                        <div
                          style={{
                            marginTop: 'auto',
                            paddingTop: '10px',
                            display: 'flex',
                            gap: '8px',
                          }}
                        >
                          <button
                            type="button"
                            className="btn btn-outline btn-sm btn-full"
                            onClick={() => setSelectedProject(project)}
                          >
                            View Details
                          </button>
                          {project.projectUrl && (
                            <a
                              href={project.projectUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-secondary btn-sm"
                              aria-label={`Open ${project.title} external link`}
                            >
                              <ExternalLink size={14} />
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <p className="text-secondary">No portfolio projects uploaded yet.</p>
              )}
            </section>
          </div>

          {/* Right-side Direct Contact Card */}
          <aside className="contact-card" aria-label="Direct contact information">
            <span className="eyebrow">Direct Connection</span>
            <h2
              style={{
                fontSize: '1.25rem',
                textTransform: 'uppercase',
                margin: '8px 0 12px',
              }}
            >
              Contact {freelancer.name.split(' ')[0]}
            </h2>

            {isClientLoggedIn ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <p className="text-secondary" style={{ fontSize: '0.875rem' }}>
                  Reach out directly via email or phone to discuss your project
                  requirements and timeline.
                </p>

                {contactLoading ? (
                  <p className="text-secondary" style={{ fontSize: '0.875rem' }}>
                    Loading verified contact details...
                  </p>
                ) : contact ? (
                  <>
                    <div
                      style={{
                        backgroundColor: 'var(--white)',
                        border: '1px solid var(--border-color)',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        fontSize: '0.875rem',
                      }}
                    >
                      <div>
                        <div className="eyebrow" style={{ fontSize: '0.6875rem' }}>
                          Email Address
                        </div>
                        <div style={{ fontWeight: 500, wordBreak: 'break-word' }}>
                          {contact.email}
                        </div>
                      </div>
                      <hr className="divider-h" />
                      <div>
                        <div className="eyebrow" style={{ fontSize: '0.6875rem' }}>
                          Phone Number
                        </div>
                        <div style={{ fontWeight: 500 }}>{contact.phone}</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary btn-full"
                      onClick={handleSendEmail}
                    >
                      <Mail size={15} /> Send Email
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline btn-full"
                      onClick={handleCallNow}
                      disabled={!contact.phone}
                    >
                      <Phone size={15} /> Call Now
                    </button>
                  </>
                ) : (
                  <p className="text-secondary" style={{ fontSize: '0.875rem' }}>
                    Contact details are currently unavailable.
                  </p>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div
                  style={{
                    backgroundColor: 'var(--white)',
                    border: '1px solid var(--border-color)',
                    padding: '16px',
                    display: 'flex',
                    gap: '12px',
                    alignItems: 'flex-start',
                  }}
                >
                  <Lock
                    size={18}
                    color="var(--dark-brown)"
                    style={{ flexShrink: 0, marginTop: '2px' }}
                  />
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                    {user
                      ? 'Contact details are available exclusively to logged-in Client accounts.'
                      : 'Sign in with a Client account to view email and phone details and connect directly.'}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={handleUnauthenticatedContact}
                >
                  <Mail size={15} /> Send Email
                </button>

                <button
                  type="button"
                  className="btn btn-outline btn-full"
                  onClick={handleUnauthenticatedContact}
                >
                  <Phone size={15} /> Call Now
                </button>

                <p className="text-secondary" style={{ fontSize: '0.75rem', textAlign: 'center' }}>
                  Clicking either button redirects to Client Login.
                </p>
              </div>
            )}
          </aside>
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
