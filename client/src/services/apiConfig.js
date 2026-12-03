export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export const SERVER_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

/**
 * Resolve stored image references (/uploads/... or external https:// URLs)
 * into browser-usable image URLs.
 */
export const resolveImageUrl = (src) => {
  if (!src || typeof src !== 'string') return '';
  const trimmed = src.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/')) {
    return `${SERVER_ORIGIN}${trimmed}`;
  }
  return trimmed;
};
