import React from 'react';

const LEVELS = [
  { value: 'low',    label: 'Guessing',   icon: 'help' },
  { value: 'medium', label: 'Fairly sure', icon: 'thumb_up' },
  { value: 'high',   label: 'Certain',    icon: 'verified' },
];

// V2 #9 — pre-submit confidence rating. Optional: null means the student skipped it.
export default function ConfidenceSelector({ value, onChange, disabled }) {
  return (
    <div className="flex items-center gap-2 mb-3 animate-slide-up">
      <span className="text-text-muted/60 text-xs font-body">How confident are you?</span>
      <div className="flex gap-1.5">
        {LEVELS.map((l) => {
          const active = value === l.value;
          return (
            <button
              key={l.value}
              type="button"
              disabled={disabled}
              onClick={() => onChange(active ? null : l.value)}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-body transition-all duration-150 border ${
                active
                  ? 'bg-primary/15 border-primary/40 text-primary font-semibold'
                  : 'border-transparent text-text-muted/60 hover:text-text-main'
              }`}
              style={!active ? { background: 'var(--card-bg)' } : undefined}
            >
              <span className="material-symbols-outlined text-sm leading-none">{l.icon}</span>
              {l.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
