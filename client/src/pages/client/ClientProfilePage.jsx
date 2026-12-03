import { Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { clientService } from '../../services/clientService';
import { validateImageFile } from '../../utils/profileUtils';
import { isValidEmail, isValidPhone } from '../../utils/validators';

export function ClientProfilePage() {
  const { syncSessionUser } = useAuth();
  const { categories, refreshData } = useData();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    avatar: '',
    preferredCategories: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let active = true;
    clientService
      .getMyProfile()
      .then((profile) => {
        if (!active || !profile) return;
        setForm({
          name: profile.name || '',
          email: profile.email || '',
          phone: profile.phone || '',
          location: profile.location || '',
          avatar: profile.avatar || '',
          preferredCategories: profile.preferredCategories || [],
        });
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Unable to load client profile.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateImageFile(file);
      setUploading(true);
      const imageUrl = await clientService.uploadProfileImage(file);
      setForm((p) => ({ ...p, avatar: imageUrl }));
      syncSessionUser({ avatar: imageUrl });
      showToast('Profile photograph uploaded.');
    } catch (err) {
      showToast(err.message || 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const togglePreferred = (catName) => {
    setForm((prev) => {
      const exists = prev.preferredCategories.includes(catName);
      return {
        ...prev,
        preferredCategories: exists
          ? prev.preferredCategories.filter((c) => c !== catName)
          : [...prev.preferredCategories, catName],
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Full name is required.';
    if (!isValidEmail(form.email)) nextErrors.email = 'Valid email is required.';
    if (!isValidPhone(form.phone)) nextErrors.phone = 'Valid phone number is required.';
    if (!form.location.trim()) nextErrors.location = 'Location is required.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const updated = await clientService.updateMyProfile({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        location: form.location.trim(),
        avatar: form.avatar.trim(),
        preferredCategories: form.preferredCategories,
      });
      syncSessionUser({ name: updated.name, email: updated.email, avatar: updated.avatar });
      refreshData();
      showToast('Client profile updated.');
    } catch (err) {
      showToast(err.message || 'Unable to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-secondary">Loading your profile...</p>;
  }

  return (
    <form className="panel" onSubmit={handleSubmit} noValidate>
      <div className="panel-header">
        <div>
          <h1 className="panel-title">My Profile</h1>
          <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
            Keep your contact information and preferred talent categories up to date.
          </p>
        </div>
        <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>

      <div className="form-group" style={{ marginBottom: '22px' }}>
        <label className="form-label">Profile Photograph</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div
            style={{
              width: 88,
              height: 88,
              border: '1px solid var(--border-color)',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            <ImageWithFallback
              src={form.avatar}
              alt={form.name}
              fallbackText={form.name}
              lazy={false}
            />
          </div>
          <div style={{ flex: 1, minWidth: 220, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input
              type="url"
              className="form-input"
              placeholder="Paste photograph URL or upload below..."
              value={form.avatar}
              onChange={(e) => setForm((p) => ({ ...p, avatar: e.target.value }))}
            />
            <label className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }}>
              <Upload size={13} /> {uploading ? 'Uploading...' : 'Upload Image'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                disabled={uploading}
                onChange={handleAvatarUpload}
              />
            </label>
          </div>
        </div>
      </div>

      <div className="form-grid-2">
        <div className="form-group">
          <label className="form-label" htmlFor="cp-name">
            Full Name
          </label>
          <input
            id="cp-name"
            type="text"
            className={`form-input ${errors.name ? 'has-error' : ''}`}
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          />
          {errors.name && <span className="form-error">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="cp-email">
            Email Address
          </label>
          <input
            id="cp-email"
            type="email"
            className={`form-input ${errors.email ? 'has-error' : ''}`}
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          />
          {errors.email && <span className="form-error">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="cp-phone">
            Phone Number
          </label>
          <input
            id="cp-phone"
            type="tel"
            className={`form-input ${errors.phone ? 'has-error' : ''}`}
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
          />
          {errors.phone && <span className="form-error">{errors.phone}</span>}
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="cp-location">
            Location
          </label>
          <input
            id="cp-location"
            type="text"
            className={`form-input ${errors.location ? 'has-error' : ''}`}
            value={form.location}
            onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
          />
          {errors.location && <span className="form-error">{errors.location}</span>}
        </div>
      </div>

      <div className="form-group" style={{ marginTop: '20px' }}>
        <span className="form-label">Preferred Categories (For Dashboard Recommendations)</span>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
          {categories.map((cat) => {
            const active = form.preferredCategories.includes(cat.name);
            return (
              <button
                key={cat.id}
                type="button"
                className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => togglePreferred(cat.name)}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>
    </form>
  );
}
