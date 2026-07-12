import React, { useState } from 'react';

export default function AnswerInput({ onSubmit, loading, questionType = 'short_answer', onSkip }) {
  const [answer, setAnswer] = useState('');

  // MCQ answers are submitted via option click in QuestionCard — no input needed
  if (questionType === 'mcq') return null;

  function handleSubmit(e) {
    e.preventDefault();
    if (!answer.trim() || loading) return;
    onSubmit(answer.trim());
  }

  const placeholder = questionType === 'written'
    ? 'Explain your reasoning clearly…'
    : 'Write your complete answer here…';

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl p-6 animate-slide-up space-y-4"
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--card-border)',
      }}
    >
      <label className="sidebar-label">Your answer</label>

      {/* Bottom-border-only textarea */}
      <textarea
        className="w-full bg-transparent text-text-main outline-none resize-none
                   border-0 border-b
                   py-2 font-body text-sm leading-relaxed transition-colors duration-150 h-28 answer-textarea"
        placeholder={placeholder}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
        disabled={loading}
        autoFocus
      />

      <div className="flex items-center justify-between pt-1">
        <span className="text-text-muted/50 text-xs font-body">
          {answer.length === 0
            ? 'Be thorough — partial answers receive partial credit'
            : `${answer.length} chars`}
        </span>

        <div className="flex items-center gap-2">
          {onSkip && (
            <button
              type="button"
              className="btn-outline flex items-center gap-1.5 text-xs py-1.5 px-3"
              onClick={onSkip}
              disabled={loading}
            >
              Skip
              <span className="material-symbols-outlined text-sm leading-none">skip_next</span>
            </button>
          )}
          <button
            type="submit"
            className="btn-primary flex items-center gap-2"
            disabled={!answer.trim() || loading}
          >
            {loading ? (
              <>
                <span className="material-symbols-outlined text-base animate-spin">progress_activity</span>
                Grading…
              </>
            ) : (
              <>
                Submit answer
                <span className="material-symbols-outlined text-base leading-none">send</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
