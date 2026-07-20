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
  nextLabel = 'Next Question',
  isSessionEnd,
  onFinish,
}) {
  const isSaved = feedback.verdict === 'saved';
  const [showAnswer, setShowAnswer] = useState(isSaved);
  const cls   = isSaved ? 'partial' : bannerClass(feedback.score);
  const icon  = isSaved ? 'bookmark' : bannerIcon(feedback.score);
  const label = isSaved ? 'Saved Question' : bannerLabel(feedback.score);
  const isCorrect   = !isSaved && feedback.score >= 70;
  const isIncorrect = !isSaved && feedback.score < 50;

  const steps = (feedback.explanation || '')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => l.replace(/^\d+[\.\)]\s*/, '').trim())
    .filter(Boolean);

  return (
    <div className="space-y-4">

      {/* ── 1. Status banner ─────────────────────────────────────── */}
      <div
        className={`feedback-banner ${cls} ${isCorrect ? 'animate-scale-in' : isIncorrect ? 'animate-shake' : 'animate-fade-up'}`}
      >
        <div className="flex items-center gap-2">
          <span
            className="material-symbols-outlined text-lg"
            style={{ fontVariationSettings: "'FILL' 1, 'wght' 400" }}
          >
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

      {/* Structured feedback blocks */}
      {showAnswer && (
        <>
          {/* What you got right */}
          {feedback.verdict && (
            <div
              className="rounded-xl p-4 animate-fade-up"
              style={{ background: 'rgba(52,211,153,0.06)', border: '1px solid rgba(52,211,153,0.20)', borderLeft: '3px solid #34d399' }}
            >
              <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 mb-1">What you got right</div>
              <p className="text-sm text-text-muted leading-relaxed"><LatexText>{feedback.verdict}</LatexText></p>
            </div>
          )}

          {/* What was missing */}
          {feedback.gap && (
            <div
              className="rounded-xl p-4 animate-fade-up"
              style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.20)', borderLeft: '3px solid #ef4444' }}
            >
              <div className="text-[10px] font-bold uppercase tracking-widest text-red-400 mb-1">What was missing</div>
              <p className="text-sm text-text-muted leading-relaxed"><LatexText>{feedback.gap}</LatexText></p>
            </div>
          )}

          {/* From your notes */}
          {feedback.source_note && (
            <div
              className="rounded-xl p-4 animate-fade-up"
              style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.20)', borderLeft: '3px solid var(--primary)' }}
            >
              <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 mb-1">From your notes</div>
              <p className="text-sm text-text-muted leading-relaxed"><LatexText>{feedback.source_note}</LatexText></p>
            </div>
          )}

          {/* Correct answer reveal (for reference) */}
          <div
            className="px-4 py-3 rounded-xl text-sm"
            style={{ background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.07)' }}
          >
            <div className="text-[10px] text-text-muted/60 uppercase tracking-widest mb-1.5">Correct Answer</div>
            {feedback.correct_answer
              ? <p className="text-text-main leading-relaxed"><LatexText>{feedback.correct_answer}</LatexText></p>
              : <p className="text-text-muted/50 italic">No answer recorded.</p>
            }
          </div>
        </>
      )}

      {/* ── 2. Step-by-step explanation ──────────────────────────── */}
      {steps.length > 0 && (
        <div
          className="rounded-2xl p-5 animate-fade-up"
          style={{ background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.07)' }}
        >
          <div className="text-[10px] font-bold uppercase tracking-widest text-text-muted/50 mb-4">
            Explanation
          </div>
          <div className="space-y-3">
            {steps.map((step, i) => (
              <div
                key={i}
                className="flex gap-3"
                style={{
                  opacity: 0,
                  animation: 'fade-up 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
                  animationDelay: `${i * 100}ms`,
                }}
              >
                <div className="step-num mt-0.5 flex-shrink-0" style={{ background: 'rgba(99,102,241,0.18)' }}>{i + 1}</div>
                <p className="text-sm text-text-muted leading-relaxed flex-1"><LatexText>{step}</LatexText></p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── 3. Mistake Analysis ──────────────────────────────────── */}
      {feedback.score != null && feedback.score < 70 && feedback.hint && (
        <div className="mistake-panel animate-fade-up">
          <div className="flex items-center gap-2 mb-2">
            <span className="material-symbols-outlined text-base text-accent">search</span>
            <span className="font-semibold text-accent text-sm">Common Mistake</span>
          </div>
          <p className="text-sm text-text-muted leading-relaxed"><LatexText>{feedback.hint}</LatexText></p>
        </div>
      )}

      {/* AI-accuracy disclaimer */}
      <p className="text-text-muted/40 text-[10px] font-body text-center">
        Grading and explanations are AI-generated and can contain mistakes — verify important answers.
      </p>

      {/* ── 4. Quick Refresher ───────────────────────────────────── */}
      {concept && (
        <div className="refresher-pill animate-fade-up">
          <div>
            <div className="text-[10px] text-text-muted/50 uppercase tracking-widest mb-0.5">
              Quick Refresher
            </div>
            <div className="text-sm text-text-main">Concept Review: {concept}</div>
          </div>
          <button
            className="text-xs text-primary hover:underline whitespace-nowrap ml-4 transition-colors"
            onClick={onExplain}
          >
            Mini-Lesson ↗
          </button>
        </div>
      )}

      {/* ── Structured explainer inline ─────────────────────────── */}
      {showExplainModal && explanation && (
        <div className="rounded-2xl p-5 space-y-4 animate-fade-up" style={{ background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.07)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className="material-symbols-outlined text-primary text-lg"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                psychology
              </span>
              <h3 className="font-semibold text-text-main">Concept Breakdown: {concept}</h3>
            </div>
            <button className="text-text-muted/50 hover:text-text-main transition-colors" onClick={onCloseModal}>
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>

          {/* Render structured explanation if available */}
          {typeof explanation === 'object' && explanation ? (
            <div className="space-y-4">
              {/* What */}
              {explanation.what && (
                <div className="rounded-lg p-4" style={{ background: 'rgba(52,211,153,0.08)', border: '1px solid rgba(52,211,153,0.2)' }}>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 mb-2">What It Is</div>
                  <p className="text-sm text-text-muted leading-relaxed"><LatexText>{explanation.what}</LatexText></p>
                </div>
              )}

              {/* Why */}
              {explanation.why && (
                <div className="rounded-lg p-4" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)' }}>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400 mb-2">Why It Matters</div>
                  <p className="text-sm text-text-muted leading-relaxed"><LatexText>{explanation.why}</LatexText></p>
                </div>
              )}

              {/* How */}
              {explanation.how && (
                <div className="rounded-lg p-4" style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)' }}>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-blue-400 mb-2">How It Works</div>
                  <p className="text-sm text-text-muted leading-relaxed"><LatexText>{explanation.how}</LatexText></p>
                </div>
              )}

              {/* Example */}
              {explanation.example && (
                <div className="rounded-lg p-4" style={{ background: 'rgba(139,92,246,0.08)', border: '1px solid rgba(139,92,246,0.2)' }}>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-violet-400 mb-2">Example</div>
                  {explanation.example.problem && (
                    <div className="mb-3">
                      <p className="text-xs font-semibold text-text-main mb-1">Problem:</p>
                      <p className="text-sm text-text-muted"><LatexText>{explanation.example.problem}</LatexText></p>
                    </div>
                  )}
                  {explanation.example.solution && (
                    <div>
                      <p className="text-xs font-semibold text-text-main mb-1">Solution:</p>
                      <p className="text-sm text-text-muted"><LatexText>{explanation.example.solution}</LatexText></p>
                    </div>
                  )}
                </div>
              )}

              {/* Pitfall */}
              {explanation.pitfall && (
                <div className="rounded-lg p-4" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-red-400 mb-2">Common Pitfall</div>
                  <p className="text-sm text-text-muted leading-relaxed"><LatexText>{explanation.pitfall}</LatexText></p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-text-muted leading-relaxed"><LatexText>{explanation}</LatexText></p>
          )}
        </div>
      )}

      {/* ── Actions row ──────────────────────────────────────────── */}
      <div className="flex gap-3 animate-fade-up" style={{ animationDelay: '0.1s' }}>
        {isSessionEnd && onFinish ? (
          <>
            <button
              className="btn-outline flex-1 flex items-center justify-center gap-2"
              onClick={onNext}
            >
              {nextLabel}
              <span className="material-symbols-outlined text-base">arrow_forward</span>
            </button>
            <button
              className="btn-primary flex items-center justify-center gap-2 px-4"
              onClick={onFinish}
            >
              Finish Session
              <span className="material-symbols-outlined text-base">flag</span>
            </button>
          </>
        ) : (
          <button
            className="btn-primary flex-1 flex items-center justify-center gap-2"
            onClick={onNext}
          >
            {nextLabel}
            <span className="material-symbols-outlined text-base">arrow_forward</span>
          </button>
        )}
      </div>
    </div>
  );
}
