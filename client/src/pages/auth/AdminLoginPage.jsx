import { ShieldAlert } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PasswordInput } from '../../components/common/PasswordInput';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { validateLoginFields } from '../../utils/validators';
import { AuthShell } from './AuthShell';

export function AdminLoginPage() {
  const { loginAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({ email: '', password: '' });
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
      await loginAdmin(values);
      showToast('Signed in to Admin Console.');
      navigate('/admin/dashboard');
    } catch (err) {
      setAuthError(err.message || 'Admin authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Restricted Administration"
      headline="PLATFORM GOVERNANCE & CURATION."
      description="Authorized administrators oversee freelancer profiles, client accounts, portfolio integrity, and service categories."
      bullets={[
        'Moderate freelancer and client account status',
        'Review and remove inappropriate portfolio entries',
        'Maintain platform skill categories and inquiries',
      ]}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
        <ShieldAlert size={16} color="var(--accent)" />
        <span className="eyebrow">Administrator Access Only</span>
      </div>
      <h2 style={{ fontSize: '1.75rem', textTransform: 'uppercase', margin: '6px 0 22px' }}>
        Admin Login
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
          <label className="form-label" htmlFor="adm-login-email">
            Admin Email Address
          </label>
          <input
            id="adm-login-email"
            type="email"
            className={`form-input ${errors.email ? 'has-error' : ''}`}
            placeholder="admin@example.com"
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
          <label className="form-label" htmlFor="adm-login-password">
            Password
          </label>
          <PasswordInput
            id="adm-login-password"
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

        <button type="submit" className="btn btn-primary btn-full" disabled={isSubmitting}>
          {isSubmitting ? 'Authenticating...' : 'Enter Admin Console'}
        </button>
      </form>
    </AuthShell>
  );
}
