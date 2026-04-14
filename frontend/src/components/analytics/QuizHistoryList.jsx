import React from 'react';

function scoreColor(score) {
  if (score >= 70) return '#34d399';
  if (score >= 50) return '#fbbf24';
  return '#f87171';
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  const month = date.toLocaleString('en-US', { month: 'short' });
  const day = date.getDate();
  return `${month} ${day}`;
}

export default function QuizHistoryList({ sessions, loading }) {
  if (loading && (!sessions || sessions.length === 0)) {
    return (
      <div className="panel p-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center gap-4 py-3" style={{ borderBottom: '1px solid var(--surface-hi)' }}>
            <div className="w-16 h-4 rounded bg-text-muted/10 animate-pulse" />
            <div className="flex-1 h-4 rounded bg-text-muted/10 animate-pulse" />
            <div className="w-12 h-4 rounded bg-text-muted/10 animate-pulse" />
          </div>
        ))}
      </div>
    );
  }

  if (!sessions || sessions.length === 0) {
    return (
      <div className="panel p-8 text-center">
        <div className="text-text-muted text-sm">
          Complete a study session to see your history here.
        </div>
      </div>
    );
  }

  return (
    <div className="panel">
      {sessions.map((session, idx) => {
        const color = scoreColor(session.avg_score);
        const date = formatDate(session.date);

        return (
          <div
            key={idx}
            className="flex items-center gap-4 px-6 py-4"
            style={{
              borderBottom: idx < sessions.length - 1 ? '1px solid var(--surface-hi)' : 'none',
              animation: `fade-up 0.25s cubic-bezier(0.16,1,0.3,1) ${idx * 0.04}s both`,
            }}
          >
            {/* Date */}
            <div className="w-16 text-sm font-medium text-text-main">{date}</div>

            {/* Topic chip */}
            <div
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-text-main flex-1"
              style={{ background: 'var(--surface-hi)' }}
            >
              {session.topic}
            </div>

            {/* Score badge */}
            <div
              className="px-3 py-1.5 rounded-lg text-xs font-semibold flex-shrink-0"
              style={{ background: `${color}18`, color }}
            >
              {Math.round(session.avg_score)}%
            </div>

            {/* Correct/Total */}
            <div className="text-xs text-text-muted flex-shrink-0 w-12 text-right">
              {session.correct}/{session.total}
            </div>
          </div>
        );
      })}
    </div>
  );
}
