import React from 'react';
import LatexText from '../ui/LatexText';

const TAC_COLORS = { K: '#60a5fa', A: '#34d399', T: '#f472b6', C: '#fbbf24', M: '#c0c1ff' };
const TAC_LABELS = { K: 'Knowledge', A: 'Application', T: 'Thinking', C: 'Communication', M: 'Mixed' };
const TAC_ICONS  = { K: 'book_2', A: 'build', T: 'psychology', C: 'chat_bubble', M: 'shuffle' };

export default function QuestionCard({ question, onSelectOption, selectedOption }) {
  const tac = question.tac_type;
  const color = TAC_COLORS[tac] || '#c0c1ff';
  const diff = question.difficulty || 1; // 1–5

  return (
    <div
      className="rounded-2xl p-6 animate-slide-up"
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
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
                  : 'var(--surface-top)',
              }}
            />
          ))}
        </div>

        <span className="text-text-muted/60 text-xs font-body ml-auto truncate max-w-[140px]">
          {question.concept_name}
        </span>
      </div>

      {/* Question text */}
      <p className="font-body text-text-main text-base leading-relaxed">
        <LatexText>{question.question_text}</LatexText>
      </p>

      {/* MCQ Options */}
      {question.question_type === 'mcq' && question.options && (
        <div className="mt-5 flex flex-col gap-2">
          {['A', 'B', 'C', 'D'].filter((l) => question.options[l]).map((letter) => (
            <button
              key={letter}
              onClick={() => onSelectOption && onSelectOption(letter)}
              disabled={!!selectedOption}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-left transition-all"
              style={{
                border: selectedOption === letter
                  ? '1px solid var(--primary-dim)'
                  : '1px solid var(--card-border)',
                background: selectedOption === letter
                  ? 'rgba(99,102,241,0.1)'
                  : 'var(--surface-hi)',
                color: selectedOption === letter ? 'var(--primary)' : 'var(--text-muted)',
                cursor: selectedOption ? 'default' : 'pointer',
              }}
            >
              <span
                className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0"
                style={{
                  border: `1px solid ${selectedOption === letter ? 'var(--primary-dim)' : 'var(--card-border)'}`,
                  color: selectedOption === letter ? '#6366f1' : 'inherit',
                }}
              >
                {letter}
              </span>
              <LatexText>{question.options[letter]}</LatexText>
            </button>
          ))}
        </div>
      )}

      {/* Hint */}
      {question.hint && (
        <details className="mt-5">
          <summary className="flex items-center gap-1.5 text-text-muted/70 text-xs font-body cursor-pointer hover:text-primary transition-colors select-none list-none">
            <span className="material-symbols-outlined text-sm leading-none">lightbulb</span>
            Show hint
          </summary>
          <p className="text-text-muted text-sm mt-2.5 pl-3 border-l leading-relaxed" style={{ borderLeftColor: 'rgba(99,102,241,0.3)' }}>
            <LatexText>{question.hint}</LatexText>
          </p>
        </details>
      )}
    </div>
  );
}
