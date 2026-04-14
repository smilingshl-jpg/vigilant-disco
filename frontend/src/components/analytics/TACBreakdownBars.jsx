import React from 'react';

const TAC_INFO = {
  K: { label: 'Knowledge', color: '#93c5fd' },
  A: { label: 'Application', color: '#6ee7b7' },
  T: { label: 'Thinking', color: '#f9a8d4' },
  C: { label: 'Communication', color: '#fcd34d' },
};

export default function TACBreakdownBars({ data }) {
  return (
    <div className="space-y-3">
      {Object.entries(TAC_INFO).map(([key, info]) => {
        const score = data?.[key] ?? null;
        const displayScore = score !== null && score !== undefined ? Math.round(score) : '—';

        return (
          <div key={key} className="flex items-center gap-3">
            {/* Label */}
            <div className="w-32">
              <div className="text-sm font-medium text-text-main">{key} — {info.label}</div>
            </div>

            {/* Bar */}
            <div
              className="flex-1 h-2 rounded-full"
              style={{ background: 'var(--surface-hi)' }}
            >
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: score ? `${Math.min(score, 100)}%` : '0%',
                  background: info.color,
                  transition: 'width 600ms cubic-bezier(0.16,1,0.3,1)',
                }}
              />
            </div>

            {/* Percentage */}
            <div
              className="text-sm font-semibold w-10 text-right"
              style={{ color: info.color }}
            >
              {displayScore}%
            </div>
          </div>
        );
      })}
    </div>
  );
}
