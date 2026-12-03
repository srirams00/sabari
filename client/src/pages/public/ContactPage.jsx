import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { contactService } from '../../services/contactService';
import { isValidEmail } from '../../utils/validators';

export function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (!isValidEmail(form.email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!form.subject.trim() || form.subject.trim().length < 3) {
      nextErrors.subject = 'Please enter a subject.';
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      nextErrors.message = 'Message must be at least 10 characters.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await contactService.submitMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      });
      setSubmitted(true);
      setForm({ name: '', email: '', subject: '', message: '' });
      showToast('Your message has been sent successfully.');
    } catch (err) {
      showToast(err.message || 'Unable to submit message.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <section className="discover-hero-header">
        <div className="container">
          <span className="eyebrow">Get In Touch</span>
          <h1 className="editorial-uppercase">CONTACT FREELANCECONNECT.</h1>
          <p className="text-secondary" style={{ marginTop: '12px', maxWidth: 620 }}>
            Have questions about showcasing your portfolio, finding talent, or
            platform guidelines? Send us a note below.
          </p>
        </div>
      </section>

      <section className="section-pad">
        <div className="container editorial-two-col">
          <div className="profile-section-box" style={{ marginBottom: 0 }}>
            <h2 className="profile-section-title">Send a Message</h2>

            {submitted && (
              <div
                style={{
                  backgroundColor: 'var(--status-available-bg)',
                  color: 'var(--status-available-text)',
                  padding: '16px',
                  marginBottom: '20px',
                  display: 'flex',
                  gap: '10px',
                  alignItems: 'flex-start',
                }}
              >
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Message received.</strong>
                  <p style={{ fontSize: '0.875rem', marginTop: '4px' }}>
                    Thank you for reaching out. Our platform team will review your inquiry shortly.
                  </p>
                </div>
              </div>
            )}

            <form
              onSubmit={handleSubmit}
              style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
              noValidate
            >
              <div className="form-group">
                <label className="form-label" htmlFor="contact-name">
                  Full Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  className={`form-input ${errors.name ? 'has-error' : ''}`}
                  placeholder="Your name"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-email">
                  Email Address
                </label>
                <input
                  id="contact-email"
                  type="email"
                  className={`form-input ${errors.email ? 'has-error' : ''}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-subject">
                  Subject
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  className={`form-input ${errors.subject ? 'has-error' : ''}`}
                  placeholder="How can we help?"
                  value={form.subject}
                  onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                />
                {errors.subject && <span className="form-error">{errors.subject}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="contact-message">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  className={`form-textarea ${errors.message ? 'has-error' : ''}`}
                  placeholder="Share details of your inquiry..."
                  value={form.message}
                  onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                />
                {errors.message && <span className="form-error">{errors.message}</span>}
              </div>

              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                <Send size={15} /> {isSubmitting ? 'Sending...' : 'Submit Message'}
              </button>
            </form>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="benefit-card" style={{ padding: '28px' }}>
              <span className="eyebrow">Platform Support Desk</span>
              <h2 style={{ fontSize: '1.25rem', textTransform: 'uppercase' }}>
                Direct Contact Details
              </h2>

              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                  marginTop: '8px',
                }}
              >
                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <Mail size={18} color="var(--dark-brown)" />
                  <div>
                    <div className="eyebrow">Support Email</div>
                    <a
                      href="mailto:hello@freelanceconnect.example.com"
                      style={{ fontWeight: 500 }}
                    >
                      hello@freelanceconnect.example.com
                    </a>
                  </div>
                </div>

                <hr className="divider-h" />

                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <Phone size={18} color="var(--dark-brown)" />
                  <div>
                    <div className="eyebrow">Telephone</div>
                    <a href="tel:+15550194400" style={{ fontWeight: 500 }}>
                      +1 (555) 019-4400
                    </a>
                  </div>
                </div>

                <hr className="divider-h" />

                <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                  <MapPin size={18} color="var(--dark-brown)" />
                  <div>
                    <div className="eyebrow">Studio Office</div>
                    <p className="text-secondary" style={{ fontSize: '0.9rem' }}>
                      42 Indiranagar 100 Feet Road, Bengaluru 560038
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="profile-section-box" style={{ marginBottom: 0 }}>
              <span className="eyebrow">Response Hours</span>
              <p className="text-secondary" style={{ marginTop: '8px', fontSize: '0.9rem' }}>
                Monday – Friday, 9:30 AM to 6:30 PM IST. For direct project
                inquiries with listed freelancers, please sign in as a Client and
                contact them via their profile page.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
