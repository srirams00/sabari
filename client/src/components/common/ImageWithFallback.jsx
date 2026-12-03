import { useState } from 'react';
import { resolveImageUrl } from '../../services/apiConfig';

export function ImageWithFallback({
  src,
  alt,
  fallbackText,
  className = '',
  lazy = true,
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const resolvedSrc = resolveImageUrl(src);
  const hasError = !resolvedSrc || failedSrc === resolvedSrc;

  if (hasError) {
    const initials = (fallbackText || alt || 'FC')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');

    return (
      <div className={`image-fallback ${className}`} aria-label={alt}>
        <span style={{ fontSize: '1.25rem' }}>{initials}</span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      loading={lazy ? 'lazy' : undefined}
      onError={() => setFailedSrc(resolvedSrc)}
    />
  );
}
