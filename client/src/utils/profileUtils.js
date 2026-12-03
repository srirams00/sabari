export const calculateProfileCompletion = (freelancer) => {
  if (!freelancer) return 0;
  const checks = [
    Boolean(freelancer.name?.trim()),
    Boolean(freelancer.title?.trim()),
    Boolean(freelancer.about?.trim() && freelancer.about.trim().length > 20),
    Boolean(freelancer.email?.trim()),
    Boolean(freelancer.phone?.trim()),
    Boolean(freelancer.location?.trim()),
    Boolean(freelancer.category?.trim()),
    freelancer.experienceYears !== undefined && freelancer.experienceYears !== '',
    Boolean(freelancer.avatar?.trim()),
    Boolean(freelancer.coverImage?.trim()),
    Array.isArray(freelancer.skills) && freelancer.skills.length >= 2,
    Array.isArray(freelancer.projects) && freelancer.projects.length >= 1,
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
};

export const getAvailabilityClass = (status) => {
  switch (status) {
    case 'Available':
      return 'status-available';
    case 'Busy':
      return 'status-busy';
    case 'Unavailable':
    default:
      return 'status-unavailable';
  }
};

export const getAccountStatusClass = (status) =>
  String(status || '').toLowerCase() === 'blocked' ? 'status-blocked' : 'status-active';

export const formatDateShort = (isoOrDate) => {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export const validateImageFile = (file) => {
  if (!file) {
    throw new Error('No file selected.');
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Please select a valid JPEG, PNG, or WebP image.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Image size must be 5 MB or less.');
  }
  return true;
};
