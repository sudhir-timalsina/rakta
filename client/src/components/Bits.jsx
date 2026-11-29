import { Link } from 'react-router-dom';
import { prettyGroup } from '../lib/format.js';

export function Drop({ size = 28, light = false }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <path d="M32 6c9 11.5 17 21 17 30a17 17 0 0 1-34 0c0-9 8-18.5 17-30z" fill="#D7263D" />
      <path d="M24.5 40a8.5 8.5 0 0 0 7.5 7.5" stroke={light ? '#1F1530' : '#FCE6E9'} strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Logo({ to = '/', light = false }) {
  return (
    <Link to={to} className={`logo ${light ? 'logo--light' : ''}`} aria-label="Rakta home">
      <Drop light={light} />
      <span>Rakta</span>
    </Link>
  );
}

/**
 * The signature element: a blood group set like a rubber stamp.
 * tone: 'ink' (default), 'crimson' (needed), 'teal' (can give), 'muted'
 */
export function Stamp({ group, size = 'md', tone = 'crimson', as: As = 'span', className = '', ...rest }) {
  return (
    <As className={`stamp stamp--${size} stamp--${tone} ${className}`} {...rest}>
      <span className="stamp__text">{prettyGroup(group)}</span>
    </As>
  );
}

export function Spinner({ label = 'Loading' }) {
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="state state--error" role="alert">
      <p className="state__title">That didn't load</p>
      <p className="state__body">{error?.message || 'Something went wrong.'}</p>
      {onRetry && (
        <button type="button" className="btn btn--ghost" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, body, action }) {
  return (
    <div className="state">
      <Drop size={44} />
      <p className="state__title">{title}</p>
      {body && <p className="state__body">{body}</p>}
      {action}
    </div>
  );
}

export function UrgencyTag({ urgency }) {
  const label = { critical: 'Critical', urgent: 'Urgent', planned: 'Planned' }[urgency] || urgency;
  return <span className={`urgency urgency--${urgency}`}>{label}</span>;
}
