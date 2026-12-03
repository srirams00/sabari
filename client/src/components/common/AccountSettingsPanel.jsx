import { useState } from 'react';
import { useToast } from '../../hooks/useToast';
import { authService } from '../../services/authService';
import { isValidEmail } from '../../utils/validators';
import { PasswordInput } from './PasswordInput';

export function AccountSettingsPanel({
  accountName,
  accountEmail,
  onSaveAccountInfo,
  extraFields = null,
}) {
  const { showToast } = useToast();

  const [info, setInfo] = useState({
    name: accountName || '',
    email: accountEmail || '',
  });
  const [prevAccount, setPrevAccount] = useState({ accountName, accountEmail });
  if (
    prevAccount.accountName !== accountName ||
    prevAccount.accountEmail !== accountEmail
  ) {
    setPrevAccount({ accountName, accountEmail });
    setInfo({ name: accountName || '', email: accountEmail || '' });
  }
  const [infoErrors, setInfoErrors] = useState({});
  const [savingInfo, setSavingInfo] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPw, setSavingPw] = useState(false);

  const handleInfoSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!info.name.trim() || info.name.trim().length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }
    if (!isValidEmail(info.email)) {
      errors.email = 'Please enter a valid email address.';
    }
    setInfoErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingInfo(true);
    try {
      await onSaveAccountInfo({
        name: info.name.trim(),
        email: info.email.trim().toLowerCase(),
      });
      showToast('Account information updated.');
    } catch (err) {
      showToast(err.message || 'Unable to update account.', 'error');
    } finally {
      setSavingInfo(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!passwords.currentPassword) {
      errors.currentPassword = 'Enter your current password.';
    }
    if (!passwords.newPassword || passwords.newPassword.length < 6) {
      errors.newPassword = 'New password must be at least 6 characters.';
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    setPwErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingPw(true);
    try {
      await authService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
        confirmPassword: passwords.confirmPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password updated successfully.');
    } catch (err) {
      showToast(err.message || 'Password update failed.', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <form className="panel" onSubmit={handleInfoSubmit} noValidate>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Account Information</h2>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Manage your primary account name and contact email.
            </p>
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={savingInfo}>
            {savingInfo ? 'Saving...' : 'Save Changes'}
          </button>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="acct-name">
              Account Name
            </label>
            <input
              id="acct-name"
              type="text"
              className={`form-input ${infoErrors.name ? 'has-error' : ''}`}
              value={info.name}
              onChange={(e) => setInfo((p) => ({ ...p, name: e.target.value }))}
            />
            {infoErrors.name && <span className="form-error">{infoErrors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="acct-email">
              Email Address
            </label>
            <input
              id="acct-email"
              type="email"
              className={`form-input ${infoErrors.email ? 'has-error' : ''}`}
              value={info.email}
              onChange={(e) => setInfo((p) => ({ ...p, email: e.target.value }))}
            />
            {infoErrors.email && <span className="form-error">{infoErrors.email}</span>}
          </div>
        </div>
        {extraFields}
      </form>

      <form className="panel" onSubmit={handlePasswordSubmit} noValidate>
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Change Password</h2>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Verify your current password to set a new secure password.
            </p>
          </div>
          <button type="submit" className="btn btn-outline btn-sm" disabled={savingPw}>
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="pw-current">
              Current Password
            </label>
            <PasswordInput
              id="pw-current"
              name="currentPassword"
              value={passwords.currentPassword}
              onChange={(e) =>
                setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
              }
              hasError={Boolean(pwErrors.currentPassword)}
            />
            {pwErrors.currentPassword && (
              <span className="form-error">{pwErrors.currentPassword}</span>
            )}
          </div>

          <div />

          <div className="form-group">
            <label className="form-label" htmlFor="pw-new">
              New Password
            </label>
            <PasswordInput
              id="pw-new"
              name="newPassword"
              value={passwords.newPassword}
              placeholder="Minimum 6 characters"
              autoComplete="new-password"
              onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
              hasError={Boolean(pwErrors.newPassword)}
            />
            {pwErrors.newPassword && (
              <span className="form-error">{pwErrors.newPassword}</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="pw-confirm">
              Confirm New Password
            </label>
            <PasswordInput
              id="pw-confirm"
              name="confirmPassword"
              value={passwords.confirmPassword}
              placeholder="Re-enter new password"
              autoComplete="new-password"
              onChange={(e) =>
                setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))
              }
              hasError={Boolean(pwErrors.confirmPassword)}
            />
            {pwErrors.confirmPassword && (
              <span className="form-error">{pwErrors.confirmPassword}</span>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
