import React, { useState } from 'react';
import LatexText from '../ui/LatexText';
import { TAC_LABELS as TAC_LABELS_BASE } from '../../constants/tac';

const TAC_LABELS = { ...TAC_LABELS_BASE, M: 'Mixed' };
const TAC_ICONS  = { K: 'book_2', A: 'build', T: 'psychology', C: 'chat_bubble', M: 'shuffle' };
const TAC_COLORS = {
  K: { text: '#93c5fd', bg: 'rgba(96,165,250,0.18)',  border: 'rgba(96,165,250,0.38)'  },
  A: { text: '#6ee7b7', bg: 'rgba(52,211,153,0.18)',  border: 'rgba(52,211,153,0.38)'  },
  T: { text: '#f9a8d4', bg: 'rgba(244,114,182,0.18)', border: 'rgba(244,114,182,0.38)' },
  C: { text: '#fcd34d', bg: 'rgba(251,191,36,0.18)',  border: 'rgba(251,191,36,0.38)'  },
  M: { text: '#a0aec0', bg: 'rgba(107,122,153,0.14)', border: 'rgba(107,122,153,0.28)' },
};

export default function QuestionCard({ question, onSelectOption, selectedOption, onToggleBookmark, hintsUsed = 0, onRevealHint }) {
  const [hintOpen, setHintOpen] = useState(false);
  // Hint ladder (V2 #7) — 3 progressive hints; falls back to the legacy single hint
  const ladder = Array.isArray(question.hints) && question.hints.length > 0 ? question.hints.slice(0, 3) : null;
  const tac  = (question.tac_type || 'M').toUpperCase();
  const diff = question.difficulty || 1;

  const diffColor = diff <= 2 ? '#34d399' : diff <= 3 ? '#fbbf24' : '#f87171';

  return (
    <div className="panel p-6 animate-fade-up">
      {/* Meta row */}
      <div className="flex items-center gap-3 mb-5">
        {/* TAC badge — tonal per type */}
        {(() => {
          const tc = TAC_COLORS[tac] || TAC_COLORS.M;
          return (
            <span
              className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded"
              style={{ background: tc.bg, color: tc.text, border: `1px solid ${tc.border}`, borderRadius: '6px', letterSpacing: '0.04em' }}
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: 13, lineHeight: 1, fontVariationSettings: "'FILL' 1, 'wght' 400" }}
              >
                {TAC_ICONS[tac] || 'help'}
              </span>
              {TAC_LABELS[tac] || tac}
            </span>
          );
        })()}

        {/* Difficulty dots */}
        <div className="flex items-center gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 rounded-full transition-colors duration-200"
              style={{ background: i < diff ? diffColor : 'var(--surface-top)' }}
            />
          ))}
        </div>

        <span className="text-text-muted/50 text-xs font-body ml-auto truncate max-w-[140px]">
          {question.concept_name}
        </span>

        {/* Bookmark toggle (V2 #8) */}
        {onToggleBookmark && (
          <button
            onClick={onToggleBookmark}
            title={question.bookmarked ? 'Remove bookmark' : 'Bookmark this question'}
            className="transition-colors duration-150"
            style={{ color: question.bookmarked ? 'var(--primary)' : 'var(--text-muted)', opacity: question.bookmarked ? 1 : 0.5 }}
          >
            <span
              className="material-symbols-outlined text-lg leading-none"
              style={{ fontVariationSettings: question.bookmarked ? "'FILL' 1" : "'FILL' 0" }}
            >
              bookmark
            </span>
          </button>
        )}
      </div>

      {/* Question text */}
      <p className="font-body text-text-main text-base leading-relaxed">
        <LatexText>{question.question_text}</LatexText>
      </p>

      {/* MCQ Options */}
      {question.question_type === 'mcq' && question.options && (
        <div className="mt-5 flex flex-col gap-2">
          {['A', 'B', 'C', 'D'].filter((l) => question.options[l]).map((letter) => {
            const isSelected = selectedOption === letter;
            return (
              <button
                key={letter}
                onClick={() => onSelectOption && onSelectOption(letter)}
                disabled={!!selectedOption}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-left transition-all duration-150"
                style={{
                  border: 'none',
                  boxShadow: isSelected
                    ? '0 0 0 2px rgba(99,102,241,0.6)'
                    : '0 0 0 1.5px rgba(255,255,255,0.07)',
                  background: isSelected ? 'rgba(99,102,241,0.08)' : 'var(--surface-hi)',
                  color: isSelected ? 'var(--primary)' : 'var(--text-muted)',
                  cursor: selectedOption ? 'default' : 'pointer',
                }}
                onMouseEnter={(e) => {
                  if (!selectedOption) {
                    e.currentTarget.style.boxShadow = '0 0 0 1.5px rgba(99,102,241,0.4)';
                    e.currentTarget.style.background = 'rgba(99,102,241,0.05)';
                    e.currentTarget.style.color = 'var(--text)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!selectedOption && !isSelected) {
                    e.currentTarget.style.boxShadow = '0 0 0 1.5px rgba(255,255,255,0.07)';
                    e.currentTarget.style.background = 'var(--surface-hi)';
                    e.currentTarget.style.color = 'var(--text-muted)';
                  }
                }}
              >
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 transition-all duration-150"
                  style={{
                    boxShadow: isSelected ? '0 0 0 1.5px rgba(99,102,241,0.55)' : '0 0 0 1px rgba(255,255,255,0.1)',
                    background: isSelected ? 'rgba(99,102,241,0.18)' : 'transparent',
                    color: isSelected ? 'var(--primary)' : 'var(--text-muted)',
                  }}
                >
                  {letter}
                </span>
                <LatexText>{question.options[letter]}</LatexText>
              </button>
            );
          })}
        </div>
      )}

      {/* Hint ladder (V2 #7) — each reveal lowers the score ceiling */}
      {ladder && (
        <div className="mt-5 space-y-2">
          {ladder.slice(0, hintsUsed).map((h, i) => (
            <p
              key={i}
              className="text-text-muted text-sm pl-3 border-l leading-relaxed animate-fade-up"
              style={{ borderLeftColor: 'rgba(99,102,241,0.3)' }}
            >
              <span className="text-primary/70 text-xs font-semibold mr-1.5">Hint {i + 1}</span>
              <LatexText>{h}</LatexText>
            </p>
          ))}
          {hintsUsed < ladder.length && onRevealHint && (
            <button
              className="flex items-center gap-1.5 text-text-muted/60 text-xs font-body cursor-pointer hover:text-primary transition-colors select-none"
              onClick={onRevealHint}
            >
              <span className="material-symbols-outlined text-sm leading-none">lightbulb</span>
              {hintsUsed === 0 ? 'Show hint' : `Show hint ${hintsUsed + 1}`}
              <span className="text-text-muted/40">
                (score ceiling {[100, 80, 70, 60][hintsUsed + 1]}%)
              </span>
            </button>
          )}
        </div>
      )}

      {/* Legacy single hint — smooth expand via grid-template-rows */}
      {!ladder && question.hint && (
        <div className="mt-5">
          <button
            className="flex items-center gap-1.5 text-text-muted/60 text-xs font-body cursor-pointer hover:text-primary transition-colors select-none"
            onClick={() => setHintOpen((o) => !o)}
          >
            <span className="material-symbols-outlined text-sm leading-none">lightbulb</span>
            {hintOpen ? 'Hide hint' : 'Show hint'}
            <span
              className="material-symbols-outlined text-xs leading-none transition-transform duration-200"
              style={{ transform: hintOpen ? 'rotate(180deg)' : 'none' }}
            >
              expand_more
            </span>
          </button>
          <div
            style={{
              display: 'grid',
              gridTemplateRows: hintOpen ? '1fr' : '0fr',
              transition: 'grid-template-rows 0.22s cubic-bezier(0.16,1,0.3,1)',
            }}
          >
            <div style={{ overflow: 'hidden' }}>
              <p className="text-text-muted text-sm mt-2.5 pl-3 border-l leading-relaxed" style={{ borderLeftColor: 'rgba(99,102,241,0.3)' }}>
                <LatexText>{question.hint}</LatexText>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
