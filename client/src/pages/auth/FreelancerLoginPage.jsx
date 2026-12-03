import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../../components/common/PasswordInput';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { validateLoginFields } from '../../utils/validators';
import { AuthShell } from './AuthShell';

export function FreelancerLoginPage() {
  const { loginFreelancer } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({
    email: '',
    password: '',
    remember: true,
  });
  const [errors, setErrors] = useState({});
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateLoginFields(values);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setIsSubmitting(true);
    try {
      const session = await loginFreelancer(values);
      showToast(`Welcome back, ${session.name}.`);
      navigate('/freelancer/overview');
    } catch (err) {
      setAuthError(err.message || 'Login failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Freelancer Portal"
      headline="MANAGE YOUR PORTFOLIO & SKILLS."
      description="Sign in to update your profile photograph, showcase new case studies, and keep your availability current."
      bullets={[
        'Update profile & cover imagery',
        'Add or refine skills with proficiency tags',
        'Manage portfolio case studies anytime',
      ]}
    >
      <span className="eyebrow">Freelancer Sign In</span>
      <h2 style={{ fontSize: '1.75rem', textTransform: 'uppercase', margin: '6px 0 22px' }}>
        Freelancer Login
      </h2>

      {authError && (
        <div
          className="status-blocked"
          style={{ padding: '12px 14px', marginBottom: '16px', fontSize: '0.875rem' }}
        >
          {authError}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
        noValidate
      >
        <div className="form-group">
          <label className="form-label" htmlFor="fl-login-email">
            Email Address
          </label>
          <input
            id="fl-login-email"
            type="email"
            className={`form-input ${errors.email ? 'has-error' : ''}`}
            placeholder="you@example.com"
            value={values.email}
            onChange={(e) => {
              setValues((p) => ({ ...p, email: e.target.value }));
              setErrors((p) => ({ ...p, email: '' }));
              setAuthError('');
            }}
          />
          {errors.email && <span className="form-error">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="fl-login-password">
            Password
          </label>
          <PasswordInput
            id="fl-login-password"
            name="password"
            value={values.password}
            onChange={(e) => {
              setValues((p) => ({ ...p, password: e.target.value }));
              setErrors((p) => ({ ...p, password: '' }));
              setAuthError('');
            }}
            hasError={Boolean(errors.password)}
          />
          {errors.password && <span className="form-error">{errors.password}</span>}
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.875rem',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={values.remember}
            onChange={(e) =>
              setValues((p) => ({ ...p, remember: e.target.checked }))
            }
          />
          <span>Remember me on this browser</span>
        </label>

        <button type="submit" className="btn btn-primary btn-full" disabled={isSubmitting}>
          {isSubmitting ? 'Signing In...' : 'Login to Freelancer Dashboard'}
        </button>
      </form>

      <p className="text-secondary" style={{ marginTop: '18px', fontSize: '0.875rem' }}>
        New to FreelanceConnect?{' '}
        <Link
          to="/register/freelancer"
          style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline' }}
        >
          Create a freelancer account
        </Link>
      </p>
    </AuthShell>
  );
}
