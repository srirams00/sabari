import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../../components/common/PasswordInput';
import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { validateRegistrationFields } from '../../utils/validators';
import { AuthShell } from './AuthShell';

export function ClientRegisterPage() {
  const { registerClient } = useAuth();
  const { refreshData } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field) => (e) => {
    setValues((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateRegistrationFields(values, { requireCategory: false });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setIsSubmitting(true);
    try {
      await registerClient(values);
      refreshData();
      showToast('Client account created. You can now contact freelancers directly.');
      navigate('/client/overview');
    } catch (err) {
      setServerError(err.message || 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Client Portal"
      headline="CONNECT DIRECTLY WITH SPECIALISTS."
      description="Create a free client account to unlock verified freelancer email addresses and phone numbers across all disciplines."
      bullets={[
        'Instant access to direct email and phone contact',
        'Personalized talent recommendations by category',
        'No booking fees or intermediary lock-in',
      ]}
    >
      <span className="eyebrow">Client Registration</span>
      <h2 style={{ fontSize: '1.75rem', textTransform: 'uppercase', margin: '6px 0 22px' }}>
        Create Client Account
      </h2>

      {serverError && (
        <div
          className="status-blocked"
          style={{ padding: '12px 14px', marginBottom: '16px', fontSize: '0.875rem' }}
        >
          {serverError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
        noValidate
      >
        <div className="form-group">
          <label className="form-label" htmlFor="cl-reg-name">
            Full Name
          </label>
          <input
            id="cl-reg-name"
            type="text"
            className={`form-input ${errors.name ? 'has-error' : ''}`}
            placeholder="e.g. Nadia Kapoor"
            value={values.name}
            onChange={handleChange('name')}
          />
          {errors.name && <span className="form-error">{errors.name}</span>}
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="cl-reg-email">
              Email Address
            </label>
            <input
              id="cl-reg-email"
              type="email"
              className={`form-input ${errors.email ? 'has-error' : ''}`}
              placeholder="you@company.example.com"
              value={values.email}
              onChange={handleChange('email')}
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cl-reg-phone">
              Phone Number
            </label>
            <input
              id="cl-reg-phone"
              type="tel"
              className={`form-input ${errors.phone ? 'has-error' : ''}`}
              placeholder="+1 (555) 018-9099"
              value={values.phone}
              onChange={handleChange('phone')}
            />
            {errors.phone && <span className="form-error">{errors.phone}</span>}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="cl-reg-location">
            Location
          </label>
          <input
            id="cl-reg-location"
            type="text"
            className={`form-input ${errors.location ? 'has-error' : ''}`}
            placeholder="City, Country"
            value={values.location}
            onChange={handleChange('location')}
          />
          {errors.location && <span className="form-error">{errors.location}</span>}
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="cl-reg-password">
              Password
            </label>
            <PasswordInput
              id="cl-reg-password"
              name="password"
              value={values.password}
              placeholder="Min. 6 characters"
              autoComplete="new-password"
              onChange={handleChange('password')}
              hasError={Boolean(errors.password)}
            />
            {errors.password && <span className="form-error">{errors.password}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="cl-reg-confirm">
              Confirm Password
            </label>
            <PasswordInput
              id="cl-reg-confirm"
              name="confirmPassword"
              value={values.confirmPassword}
              placeholder="Repeat password"
              autoComplete="new-password"
              onChange={handleChange('confirmPassword')}
              hasError={Boolean(errors.confirmPassword)}
            />
            {errors.confirmPassword && (
              <span className="form-error">{errors.confirmPassword}</span>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-full"
          style={{ marginTop: '6px' }}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Creating Account...' : 'Register Client Account'}
        </button>
      </form>

      <p className="text-secondary" style={{ marginTop: '18px', fontSize: '0.875rem' }}>
        Already have a client account?{' '}
        <Link
          to="/login/client"
          style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline' }}
        >
          Sign in here
        </Link>
      </p>
    </AuthShell>
  );
}
