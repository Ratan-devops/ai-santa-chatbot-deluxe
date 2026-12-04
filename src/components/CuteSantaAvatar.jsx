import { Sparkles, Snowflake, AlertTriangle } from 'lucide-react';

/**
 * Animated Cute Santa avatar component using our generated kawaii Santa illustration.
 * Visually reacts to chatbot state: idle, thinking, speaking, or error.
 */
export default function CuteSantaAvatar({ state = 'idle', size = 'md', showBadge = true }) {
  const sizeClasses = {
    xs: 'santa-avatar--xs',
    sm: 'santa-avatar--sm',
    md: 'santa-avatar--md',
    lg: 'santa-avatar--lg',
  }[size] || 'santa-avatar--md';

  const statusText = {
    idle: 'Ready for wishes',
    thinking: 'Thinking & planning...',
    speaking: 'Delivering live AI output',
    error: 'North Pole signal issue',
  }[state];

  return (
    <div className={`santa-avatar ${sizeClasses} santa-avatar--${state}`} title={statusText}>
      <div className="santa-avatar__ring" aria-hidden="true" />
      <div className="santa-avatar__glow" aria-hidden="true" />
      <img
        src="/images/cute-santa.jpg"
        alt="Cute AI Santa mascot"
        className="santa-avatar__img"
        loading="eager"
      />

      {showBadge && (
        <span className="santa-avatar__badge" aria-hidden="true">
          {state === 'thinking' ? (
            <Snowflake size={size === 'lg' ? 16 : 12} className="spin-slow" />
          ) : state === 'error' ? (
            <AlertTriangle size={size === 'lg' ? 16 : 12} />
          ) : (
            <Sparkles size={size === 'lg' ? 16 : 12} />
          )}
        </span>
      )}
    </div>
  );
}
