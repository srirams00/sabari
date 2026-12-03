import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../../components/common/PasswordInput';
import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { validateRegistrationFields } from '../../utils/validators';
import { AuthShell } from './AuthShell';

export function FreelancerRegisterPage() {
  const { registerFreelancer } = useAuth();
  const { categories, refreshData } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    category: categories[0]?.name || '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedCategory = values.category || categories[0]?.name || '';

  const handleChange = (field) => (e) => {
    setValues((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...values, category: selectedCategory };
    const validation = validateRegistrationFields(payload, { requireCategory: true });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setIsSubmitting(true);
    try {
      await registerFreelancer(payload);
      refreshData();
      showToast('Freelancer account created. Welcome to your dashboard!');
      navigate('/freelancer/overview');
    } catch (err) {
      setServerError(err.message || 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Freelancer Portal"
      headline="CREATE YOUR TALENT PROFILE."
      description="Publish your skills, showcase your best case studies, and let clients connect directly via email or phone."
      bullets={[
        'Zero commission on client projects',
        'Structured skills and portfolio gallery',
        'Live availability status control',
      ]}
    >
      <span className="eyebrow">Freelancer Registration</span>
      <h2 style={{ fontSize: '1.75rem', textTransform: 'uppercase', margin: '6px 0 22px' }}>
        Join as a Freelancer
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
          <label className="form-label" htmlFor="fl-reg-name">
            Full Name
          </label>
          <input
            id="fl-reg-name"
            type="text"
            className={`form-input ${errors.name ? 'has-error' : ''}`}
            placeholder="e.g. Aarav Kulkarni"
            value={values.name}
            onChange={handleChange('name')}
          />
          {errors.name && <span className="form-error">{errors.name}</span>}
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="fl-reg-email">
              Email Address
            </label>
            <input
              id="fl-reg-email"
              type="email"
              className={`form-input ${errors.email ? 'has-error' : ''}`}
              placeholder="name@example.com"
              value={values.email}
              onChange={handleChange('email')}
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="fl-reg-phone">
              Phone Number
            </label>
            <input
              id="fl-reg-phone"
              type="tel"
              className={`form-input ${errors.phone ? 'has-error' : ''}`}
              placeholder="+1 (555) 010-2499"
              value={values.phone}
              onChange={handleChange('phone')}
            />
            {errors.phone && <span className="form-error">{errors.phone}</span>}
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="fl-reg-location">
              Location
            </label>
            <input
              id="fl-reg-location"
              type="text"
              className={`form-input ${errors.location ? 'has-error' : ''}`}
              placeholder="City, Country"
              value={values.location}
              onChange={handleChange('location')}
            />
            {errors.location && <span className="form-error">{errors.location}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="fl-reg-category">
              Professional Category
            </label>
            <select
              id="fl-reg-category"
              className={`form-select ${errors.category ? 'has-error' : ''}`}
              value={selectedCategory}
              onChange={handleChange('category')}
            >
              {categories.length === 0 && <option value="">Loading categories...</option>}
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.category && <span className="form-error">{errors.category}</span>}
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="fl-reg-password">
              Password
            </label>
            <PasswordInput
              id="fl-reg-password"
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
            <label className="form-label" htmlFor="fl-reg-confirm">
              Confirm Password
            </label>
            <PasswordInput
              id="fl-reg-confirm"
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
          {isSubmitting ? 'Creating Account...' : 'Create Freelancer Account'}
        </button>
      </form>

      <p className="text-secondary" style={{ marginTop: '18px', fontSize: '0.875rem' }}>
        Already registered as a freelancer?{' '}
        <Link
          to="/login/freelancer"
          style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline' }}
        >
          Login here
        </Link>
      </p>
    </AuthShell>
  );
}
