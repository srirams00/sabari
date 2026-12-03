import { Info, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ImageWithFallback } from '../../components/common/ImageWithFallback';
import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { freelancerService } from '../../services/freelancerService';
import { validateImageFile } from '../../utils/profileUtils';
import { isValidEmail, isValidPhone, isValidUrl } from '../../utils/validators';

export function FreelancerProfileEditPage() {
  const { syncSessionUser } = useAuth();
  const { categories, refreshData } = useData();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: '',
    title: '',
    about: '',
    email: '',
    phone: '',
    location: '',
    experienceYears: 1,
    category: '',
    availability: 'Available',
    website: '',
    avatar: '',
    coverImage: '',
    servicesText: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let active = true;
    freelancerService
      .getMyProfile()
      .then((data) => {
        if (!active || !data?.profile) return;
        const p = data.profile;
        setForm({
          name: p.name || '',
          title: p.title || '',
          about: p.about || '',
          email: p.email || '',
          phone: p.phone || '',
          location: p.location || '',
          experienceYears: p.experienceYears ?? 1,
          category: p.category || categories[0]?.name || '',
          availability: p.availability || 'Available',
          website: p.website || '',
          avatar: p.avatar || '',
          coverImage: p.coverImage || '',
          servicesText: (p.services || []).join('\n'),
        });
      })
      .catch((err) => {
        if (active) showToast(err.message || 'Unable to load profile.', 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [categories, showToast]);

  const handleImageUpload = (field) => async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      validateImageFile(file);
      setUploadingField(field);
      const imageUrl =
        field === 'avatar'
          ? await freelancerService.uploadProfileImage(file)
          : await freelancerService.uploadCoverImage(file);
      setForm((prev) => ({ ...prev, [field]: imageUrl }));
      if (field === 'avatar') {
        syncSessionUser({ avatar: imageUrl });
      }
      refreshData();
      showToast(
        field === 'avatar'
          ? 'Profile photograph uploaded.'
          : 'Cover image uploaded.'
      );
    } catch (err) {
      showToast(err.message || 'Image upload failed.', 'error');
    } finally {
      setUploadingField('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Full name is required.';
    if (!form.title.trim()) nextErrors.title = 'Professional title is required.';
    if (!isValidEmail(form.email)) nextErrors.email = 'Valid email is required.';
    if (!isValidPhone(form.phone)) nextErrors.phone = 'Valid phone number is required.';
    if (!form.location.trim()) nextErrors.location = 'Location is required.';
    if (Number(form.experienceYears) < 0 || Number(form.experienceYears) > 60) {
      nextErrors.experienceYears = 'Enter valid years of experience (0–60).';
    }
    if (!isValidUrl(form.website)) {
      nextErrors.website = 'Enter a valid URL starting with https:// or http://';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const services = form.servicesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      const data = await freelancerService.updateMyProfile({
        name: form.name.trim(),
        title: form.title.trim(),
        about: form.about.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        location: form.location.trim(),
        experienceYears: Number(form.experienceYears),
        category: form.category,
        availability: form.availability,
        website: form.website.trim(),
        avatar: form.avatar.trim(),
        coverImage: form.coverImage.trim(),
        services,
      });
      const updated = data.profile;
      syncSessionUser({ name: updated.name, email: updated.email, avatar: updated.avatar });
      refreshData();
      showToast('Profile saved and reflected across the platform.');
    } catch (err) {
      showToast(err.message || 'Unable to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="text-secondary">Loading your profile...</p>;
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <div className="panel">
        <div className="panel-header">
          <div>
            <h1 className="panel-title">My Profile</h1>
            <p className="text-secondary" style={{ fontSize: '0.85rem' }}>
              Changes made here update your public profile and discovery listing immediately.
            </p>
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </div>

        <div
          style={{
            backgroundColor: 'var(--bg-main)',
            border: '1px solid var(--border-color)',
            padding: '12px 14px',
            marginBottom: '22px',
            display: 'flex',
            gap: '10px',
            alignItems: 'center',
            fontSize: '0.85rem',
            color: 'var(--text-secondary)',
          }}
        >
          <Info size={16} color="var(--dark-brown)" style={{ flexShrink: 0 }} />
          <span>
            <strong>Direct Contact Notice:</strong> Your email address and phone number
            are hidden from public visitors, and will be visible exclusively to
            registered, active Client accounts so they can contact you directly.
          </span>
        </div>

        {/* Cover & Avatar Previews */}
        <div className="form-grid-2" style={{ marginBottom: '24px' }}>
          <div className="form-group">
            <label className="form-label">Profile Photograph</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  width: 84,
                  height: 84,
                  border: '1px solid var(--border-color)',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                <ImageWithFallback
                  src={form.avatar}
                  alt="Profile preview"
                  fallbackText={form.name}
                  lazy={false}
                />
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  type="url"
                  className="form-input"
                  placeholder="Paste image URL or upload below..."
                  value={form.avatar}
                  onChange={(e) => setForm((p) => ({ ...p, avatar: e.target.value }))}
                />
                <label className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }}>
                  <Upload size={13} />{' '}
                  {uploadingField === 'avatar' ? 'Uploading...' : 'Upload Image'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    disabled={uploadingField === 'avatar'}
                    onChange={handleImageUpload('avatar')}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Cover Image</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  width: 128,
                  height: 84,
                  border: '1px solid var(--border-color)',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                <ImageWithFallback
                  src={form.coverImage}
                  alt="Cover preview"
                  fallbackText="Cover"
                  lazy={false}
                />
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <input
                  type="url"
                  className="form-input"
                  placeholder="Paste cover image URL or upload below..."
                  value={form.coverImage}
                  onChange={(e) => setForm((p) => ({ ...p, coverImage: e.target.value }))}
                />
                <label className="btn btn-secondary btn-sm" style={{ width: 'fit-content' }}>
                  <Upload size={13} />{' '}
                  {uploadingField === 'coverImage' ? 'Uploading...' : 'Upload Cover'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    disabled={uploadingField === 'coverImage'}
                    onChange={handleImageUpload('coverImage')}
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label" htmlFor="prof-name">
              Full Name
            </label>
            <input
              id="prof-name"
              type="text"
              className={`form-input ${errors.name ? 'has-error' : ''}`}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            />
            {errors.name && <span className="form-error">{errors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-title">
              Professional Title
            </label>
            <input
              id="prof-title"
              type="text"
              className={`form-input ${errors.title ? 'has-error' : ''}`}
              placeholder="e.g. Senior Frontend Architect"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            />
            {errors.title && <span className="form-error">{errors.title}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-email">
              Email Address
            </label>
            <input
              id="prof-email"
              type="email"
              className={`form-input ${errors.email ? 'has-error' : ''}`}
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            />
            {errors.email && <span className="form-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-phone">
              Phone Number
            </label>
            <input
              id="prof-phone"
              type="tel"
              className={`form-input ${errors.phone ? 'has-error' : ''}`}
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
            {errors.phone && <span className="form-error">{errors.phone}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-location">
              Location
            </label>
            <input
              id="prof-location"
              type="text"
              className={`form-input ${errors.location ? 'has-error' : ''}`}
              value={form.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
            />
            {errors.location && <span className="form-error">{errors.location}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-exp">
              Years of Experience
            </label>
            <input
              id="prof-exp"
              type="number"
              min="0"
              max="60"
              className={`form-input ${errors.experienceYears ? 'has-error' : ''}`}
              value={form.experienceYears}
              onChange={(e) =>
                setForm((p) => ({ ...p, experienceYears: e.target.value }))
              }
            />
            {errors.experienceYears && (
              <span className="form-error">{errors.experienceYears}</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-category">
              Professional Category
            </label>
            <select
              id="prof-category"
              className="form-select"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.name}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="prof-avail">
              Availability Status
            </label>
            <select
              id="prof-avail"
              className="form-select"
              value={form.availability}
              onChange={(e) =>
                setForm((p) => ({ ...p, availability: e.target.value }))
              }
            >
              <option value="Available">Available</option>
              <option value="Busy">Busy</option>
              <option value="Unavailable">Unavailable</option>
            </select>
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label" htmlFor="prof-website">
              Personal Website Link
            </label>
            <input
              id="prof-website"
              type="url"
              className={`form-input ${errors.website ? 'has-error' : ''}`}
              placeholder="https://yourportfolio.com"
              value={form.website}
              onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
            />
            {errors.website && <span className="form-error">{errors.website}</span>}
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label" htmlFor="prof-about">
              About Me
            </label>
            <textarea
              id="prof-about"
              className="form-textarea"
              placeholder="Describe your experience, focus areas, and ideal collaborations..."
              value={form.about}
              onChange={(e) => setForm((p) => ({ ...p, about: e.target.value }))}
            />
          </div>

          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label" htmlFor="prof-services">
              Services Offered (one per line)
            </label>
            <textarea
              id="prof-services"
              className="form-textarea"
              placeholder={'Custom React Applications\nDesign System Audits'}
              value={form.servicesText}
              onChange={(e) => setForm((p) => ({ ...p, servicesText: e.target.value }))}
            />
          </div>
        </div>
      </div>
    </form>
  );
}
