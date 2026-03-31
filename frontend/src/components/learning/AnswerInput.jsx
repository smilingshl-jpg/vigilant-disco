import React, { useState } from 'react';

export default function AnswerInput({ onSubmit, loading, questionType = 'short_answer' }) {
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
        background: 'rgba(19, 27, 46, 0.6)',
        border: '1px solid rgba(255,255,255,0.05)',
      }}
    >
      <label className="sidebar-label">Your answer</label>

      {/* Bottom-border-only textarea */}
      <textarea
        className="w-full bg-transparent text-text-main placeholder-text-muted/40 outline-none resize-none
                   border-0 border-b border-border/60 focus:border-primary
                   py-2 font-body text-sm leading-relaxed transition-colors duration-150 h-28"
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
    </form>
  );
}
