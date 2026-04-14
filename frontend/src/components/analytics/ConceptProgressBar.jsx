import React from 'react';

function getBadge(score) {
  if (score === null) return null;
  if (score >= 70) return { text: 'Strong', bg: 'rgba(52,211,153,0.12)', color: '#34d399' };
  if (score >= 50) return { text: 'Review', bg: 'rgba(251,191,36,0.12)', color: 'var(--accent)' };
  return { text: 'Needs Work', bg: 'rgba(248,113,113,0.12)', color: '#f87171' };
}

function getBarColor(score) {
  if (score === null) return 'var(--text-muted)';
  if (score >= 70) return '#34d399';
  if (score >= 50) return 'var(--accent)';
  return '#f87171';
}

export default function ConceptProgressBar({ concept, score, attemptCount }) {
  const badge = getBadge(score);
  const barColor = getBarColor(score);
  const displayScore = score ?? '—';

  return (
    <div className="flex items-center gap-4 py-3" style={{ borderBottom: '1px solid var(--surface-hi)' }}>
      {/* Concept name */}
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-text-main truncate">{concept}</div>
        {attemptCount > 0 && (
          <div className="text-xs text-text-muted/60 mt-0.5">{attemptCount} question{attemptCount !== 1 ? 's' : ''}</div>
        )}
      </div>

      {/* Progress bar */}
      <div
        className="flex-1 h-2 rounded-full"
        style={{ background: 'var(--surface-hi)', minWidth: '120px' }}
      >
        <div
          className="h-full rounded-full transition-all"
          style={{
            width: score ? `${Math.min(score, 100)}%` : '0%',
            background: barColor,
            transition: 'width 600ms cubic-bezier(0.16,1,0.3,1)',
          }}
        />
      </div>

      {/* Score percentage */}
      <div
        className="text-sm font-semibold w-12 text-right"
        style={{ color: barColor }}
      >
        {displayScore}%
      </div>

      {/* Badge */}
      {badge && (
        <div
          className="text-xs font-semibold px-2.5 py-1 rounded whitespace-nowrap"
          style={{ background: badge.bg, color: badge.color }}
        >
          {badge.text}
        </div>
      )}
    </div>
  );
}
