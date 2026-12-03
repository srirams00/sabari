/**
 * Validate external HTTP/HTTPS URLs safely (blocks javascript:, data:, etc.).
 */
function isValidExternalUrl(value) {
  if (!value || !String(value).trim()) return true;
  try {
    const parsed = new URL(String(value).trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validate image references that may be either a safe local /uploads/ path or an HTTP/HTTPS URL.
 */
function isValidImageReference(value) {
  if (!value || !String(value).trim()) return true;
  const trimmed = String(value).trim();
  if (/^\/uploads\/(profiles|covers|portfolios)\/[a-zA-Z0-9._-]+$/.test(trimmed)) {
    return true;
  }
  return isValidExternalUrl(trimmed);
}

/**
 * Normalize a skill name by collapsing repeated spaces and trimming edges.
 */
function normalizeSkillName(name) {
  return String(name || '')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Sanitize phone numbers for safe tel: URI construction.
 */
function sanitizePhoneForTel(phone) {
  return String(phone || '').replace(/[^\d+]/g, '');
}

/**
 * Compute profile completion percentage matching the frontend profile indicators.
 */
function calculateProfileCompletion(profile) {
  if (!profile) return 0;
  const checks = [
    Boolean(profile.name && profile.name.trim()),
    Boolean(profile.title && profile.title.trim()),
    Boolean(profile.about && profile.about.trim().length > 20),
    Boolean(profile.email && profile.email.trim()),
    Boolean(profile.phone && profile.phone.trim()),
    Boolean(profile.location && profile.location.trim()),
    Boolean(profile.category && profile.category.trim()),
    profile.experienceYears !== undefined && profile.experienceYears !== null && profile.experienceYears !== '',
    Boolean(profile.avatar && profile.avatar.trim()),
    Boolean(profile.coverImage && profile.coverImage.trim()),
    Array.isArray(profile.skills) && profile.skills.length >= 2,
    Array.isArray(profile.projects) && profile.projects.length >= 1,
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}

module.exports = {
  isValidExternalUrl,
  isValidImageReference,
  normalizeSkillName,
  sanitizePhoneForTel,
  calculateProfileCompletion,
};
