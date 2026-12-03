import { SearchX } from 'lucide-react';

export function EmptyState({
  icon: Icon = SearchX,
  title,
  description,
  actionLabel,
  onAction,
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Icon size={22} />
      </div>
      <h3 style={{ fontSize: '1.125rem', textTransform: 'uppercase' }}>{title}</h3>
      {description && (
        <p className="text-secondary" style={{ maxWidth: 420, fontSize: '0.9rem' }}>
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <button type="button" className="btn btn-outline btn-sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
