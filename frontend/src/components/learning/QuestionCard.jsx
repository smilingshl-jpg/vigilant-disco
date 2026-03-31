import React from 'react';

const TAC_COLORS = { K: '#60a5fa', A: '#34d399', T: '#f472b6', C: '#fbbf24' };
const TAC_LABELS = { K: 'Knowledge', A: 'Application', T: 'Thinking', C: 'Communication' };
const TAC_ICONS  = { K: 'book_2', A: 'build', T: 'psychology', C: 'chat_bubble' };

export default function QuestionCard({ question }) {
  const tac = question.tac_type;
  const color = TAC_COLORS[tac] || '#c0c1ff';
  const diff = question.difficulty || 1; // 1–5

  return (
    <div
      className="rounded-2xl p-6 animate-slide-up"
      style={{
        background: 'rgba(30, 39, 64, 0.7)',
        border: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      {/* Meta row */}
      <div className="flex items-center gap-3 mb-5">
        {/* TAC badge */}
        <span
          className="tac-badge flex items-center gap-1"
          style={{ background: color + '18', color }}
        >
          <span
            className="material-symbols-outlined"
            style={{ fontSize: 13, lineHeight: 1, fontVariationSettings: "'FILL' 1, 'wght' 400" }}
          >
            {TAC_ICONS[tac] || 'help'}
          </span>
          {TAC_LABELS[tac] || tac}
        </span>

        {/* Difficulty dots */}
        <div className="flex items-center gap-1 ml-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 rounded-full transition-colors"
              style={{
                background: i < diff
                  ? (diff <= 2 ? '#34d399' : diff <= 3 ? '#fbbf24' : '#f87171')
                  : 'rgba(255,255,255,0.12)',
              }}
            />
          ))}
        </div>

        <span className="text-text-muted/60 text-xs font-body ml-auto truncate max-w-[140px]">
          {question.concept_name}
        </span>
      </div>

      {/* Question text */}
      <p className="font-body text-text-main text-base leading-relaxed whitespace-pre-wrap">
        {question.question_text}
      </p>

      {/* Hint */}
      {question.hint && (
        <details className="mt-5">
          <summary className="flex items-center gap-1.5 text-text-muted/70 text-xs font-body cursor-pointer hover:text-primary transition-colors select-none list-none">
            <span className="material-symbols-outlined text-sm leading-none">lightbulb</span>
            Show hint
          </summary>
          <p className="text-text-muted text-sm mt-2.5 pl-3 border-l border-primary/30 leading-relaxed">
            {question.hint}
          </p>
        </details>
      )}
    </div>
  );
}
