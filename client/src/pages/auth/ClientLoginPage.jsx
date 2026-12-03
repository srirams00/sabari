import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PasswordInput } from '../../components/common/PasswordInput';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { validateLoginFields } from '../../utils/validators';
import { AuthShell } from './AuthShell';

export function ClientLoginPage() {
  const { loginClient } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from || '/client/overview';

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
      const session = await loginClient(values);
      showToast(`Signed in as ${session.name}.`);
      navigate(returnTo, { replace: true });
    } catch (err) {
      setAuthError(err.message || 'Login failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Client Portal"
      headline="UNLOCK DIRECT CONTACT DETAILS."
      description="Log in to your client account to discover recommended freelancers and reach out immediately via email or phone."
      bullets={[
        'One-click Send Email and Call Now access',
        'Explore curated portfolios across 10 disciplines',
        'Manage your client profile seamlessly',
      ]}
    >
      <span className="eyebrow">Client Sign In</span>
      <h2 style={{ fontSize: '1.75rem', textTransform: 'uppercase', margin: '6px 0 22px' }}>
        Client Login
      </h2>

      {location.state?.from && (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            padding: '12px 14px',
            marginBottom: '16px',
            fontSize: '0.85rem',
          }}
        >
          Please sign in with your client account to view contact details and reach
          the freelancer directly.
        </div>
      )}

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
          <label className="form-label" htmlFor="cl-login-email">
            Email Address
          </label>
          <input
            id="cl-login-email"
            type="email"
            className={`form-input ${errors.email ? 'has-error' : ''}`}
            placeholder="you@company.example.com"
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
          <label className="form-label" htmlFor="cl-login-password">
            Password
          </label>
          <PasswordInput
            id="cl-login-password"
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
          {isSubmitting ? 'Signing In...' : 'Login to Client Dashboard'}
        </button>
      </form>

      <p className="text-secondary" style={{ marginTop: '18px', fontSize: '0.875rem' }}>
        Need a client account?{' '}
        <Link
          to="/register/client"
          style={{ color: 'var(--text-primary)', fontWeight: 600, textDecoration: 'underline' }}
        >
          Register here
        </Link>
      </p>
    </AuthShell>
  );
}
