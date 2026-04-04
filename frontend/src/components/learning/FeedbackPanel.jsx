import React, { useState } from 'react';
import LatexText from '../ui/LatexText';

function bannerClass(score) {
  if (score >= 70) return 'correct';
  if (score >= 50) return 'partial';
  return 'incorrect';
}
function bannerIcon(score) {
  if (score >= 70) return 'check_circle';
  if (score >= 50) return 'pending';
  return 'cancel';
}
function bannerLabel(score) {
  if (score >= 70) return 'Correct';
  if (score >= 50) return 'Partial Credit';
  return 'Incorrect';
}

export default function FeedbackPanel({
  feedback,
  concept,
  onNext,
  onExplain,
  explanation,
  showExplainModal,
  onCloseModal,
  nextLabel = "Next Question",
}) {
  const isSaved = feedback.verdict === 'saved';
  const [showAnswer, setShowAnswer] = useState(isSaved);
  const cls    = isSaved ? 'partial' : bannerClass(feedback.score);
  const icon   = isSaved ? 'bookmark' : bannerIcon(feedback.score);
  const label  = isSaved ? 'Saved Question' : bannerLabel(feedback.score);

  // Split explanation into numbered steps
  const steps = (feedback.explanation || '')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => l.replace(/^\d+[\.\)]\s*/, '').trim())
    .filter(Boolean);

  return (
    <div className="space-y-4 animate-slide-up">

      {/* ── 1. Status banner ─────────────────────────────────────── */}
      <div className={`feedback-banner ${cls}`}>
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-lg"
            style={{ fontVariationSettings: "'FILL' 1, 'wght' 400" }}>
            {icon}
          </span>
          <span>{label}</span>
          {!isSaved && feedback.score != null && (
            <span className="font-normal opacity-70 text-xs ml-1">({feedback.score}%)</span>
          )}
        </div>
        <button
          className="text-xs opacity-50 hover:opacity-90 transition-opacity"
          onClick={() => setShowAnswer(!showAnswer)}
        >
          {showAnswer ? 'Hide answer' : 'View Details ↓'}
        </button>
      </div>

      {/* Correct answer reveal */}
      {showAnswer && (
        <div
          className="px-4 py-3 rounded-xl text-sm"
          style={{ background: 'var(--surface-hi)', border: '1px solid var(--card-border)' }}
        >
          <div className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-1">Correct Answer</div>
          {feedback.correct_answer
            ? <p className="text-text-main leading-relaxed"><LatexText>{feedback.correct_answer}</LatexText></p>
            : <p className="text-text-muted/50 italic">No answer recorded — submit the question to see the answer.</p>
          }
        </div>
      )}

      {/* ── 2. Step-by-step explanation ──────────────────────────── */}
      {steps.length > 0 && (
        <div
          className="rounded-2xl p-5"
          style={{ background: 'var(--card-hi-bg)', border: '1px solid var(--card-border)' }}
        >
          <div className="text-[10px] font-bold uppercase tracking-widest text-text-muted/60 mb-4 text-center">
            · Step-by-Step Explanation ·
          </div>
          <div className="space-y-3">
            {steps.map((step, i) => (
              <div key={i} className="flex gap-3">
                <div className="step-num mt-0.5">{i + 1}</div>
                <p className="text-sm text-text-muted leading-relaxed flex-1"><LatexText>{step}</LatexText></p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 3. Mistake Analysis (only if incorrect/partial) ──────── */}
      {feedback.score != null && feedback.score < 70 && feedback.hint && (
        <div className="mistake-panel">
          <div className="flex items-center gap-2 mb-2">
            <span className="material-symbols-outlined text-base text-accent">search</span>
            <span className="font-semibold text-accent text-sm">Common Mistake Detected</span>
          </div>
          <p className="text-sm text-text-muted leading-relaxed"><LatexText>{feedback.hint}</LatexText></p>
        </div>
      )}

      {/* ── 4. Quick Refresher pill ──────────────────────────────── */}
      {concept && (
        <div className="refresher-pill">
          <div>
            <div className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-0.5">
              Quick Refresher
            </div>
            <div className="text-sm text-text-main">Concept Review: {concept}</div>
          </div>
          <button
            className="text-xs text-primary hover:underline whitespace-nowrap ml-4 transition-colors"
            onClick={onExplain}
          >
            OPEN MINI-LESSON ↗
          </button>
        </div>
      )}

      {/* ── AI explanation modal ─────────────────────────────────── */}
      {showExplainModal && explanation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: 'var(--overlay)', backdropFilter: 'blur(8px)' }}
          onClick={onCloseModal}
        >
          <div
            className="glass-card max-w-lg w-full max-h-[70vh] overflow-y-auto animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary text-lg"
                  style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                <h3 className="font-display text-lg text-text-main">Mini-Lesson: {concept}</h3>
              </div>
              <button
                className="text-text-muted/50 hover:text-text-main transition-colors"
                onClick={onCloseModal}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <p className="text-sm text-text-muted leading-relaxed whitespace-pre-wrap"><LatexText>{explanation}</LatexText></p>
          </div>
        </div>
      )}

      {/* ── Actions row ──────────────────────────────────────────── */}
      <div className="flex gap-3">
        <button
          className="btn-primary flex-1 flex items-center justify-center gap-2"
          onClick={onNext}
        >
          {nextLabel}
          <span className="material-symbols-outlined text-base">arrow_forward</span>
        </button>
      </div>
    </div>
  );
}
