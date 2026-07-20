import React from 'react';
import LatexText from '../ui/LatexText';

export default function WorkedExample({ example, loading, onDismiss }) {
  if (loading) {
    return (
      <div className="rounded-2xl p-6 space-y-4 mb-4" style={{ background: 'var(--surface)', border: '1px solid rgba(255,255,255,0.07)' }}>
        <div className="skeleton h-4 w-32 rounded-full" />
        <div className="skeleton h-20 w-full rounded-xl" />
        <div className="space-y-3">
          <div className="skeleton h-3 w-full rounded-full" />
          <div className="skeleton h-3 w-5/6 rounded-full" />
        </div>
      </div>
    );
  }

  if (!example) return null;

  return (
    <div className="rounded-2xl p-5 mb-4 animate-fade-up" style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.25)' }}>
      <div className="flex items-center gap-2 mb-4">
        <span className="material-symbols-outlined text-primary text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
          lightbulb
        </span>
        <h4 className="font-semibold text-sm text-text-main">Worked Example</h4>
      </div>

      {/* Problem */}
      <div className="mb-4">
        <div className="text-[10px] font-bold uppercase tracking-widest text-text-muted/60 mb-2">Problem</div>
        <p className="text-sm text-text-muted leading-relaxed">
          <LatexText>{example.problem}</LatexText>
        </p>
      </div>

      {/* Steps with annotations */}
      {example.steps && example.steps.length > 0 && (
        <div className="space-y-3 mb-4">
          <div className="text-[10px] font-bold uppercase tracking-widest text-text-muted/60">Solution Steps</div>
          {example.steps.map((item, i) => (
            <div
              key={i}
              className="flex gap-3"
              style={{
                opacity: 0,
                animation: 'fade-up 0.4s cubic-bezier(0.16,1,0.3,1) forwards',
                animationDelay: `${i * 100}ms`,
              }}
            >
              <div className="step-num mt-0.5 flex-shrink-0 bg-primary/20">{i + 1}</div>
              <div className="flex-1">
                <p className="text-sm text-text-muted leading-relaxed">
                  <LatexText>{item.step}</LatexText>
                </p>
                {item.annotation && (
                  <p className="text-xs text-text-muted/50 italic mt-1 ml-2 border-l border-text-muted/30 pl-2">
                    💡 {item.annotation}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Takeaway */}
      {example.takeaway && (
        <div className="rounded-lg p-3 mb-3 bg-white/[0.03]">
          <p className="text-xs font-semibold text-primary mb-1">Key Takeaway</p>
          <p className="text-sm text-text-muted leading-relaxed">
            <LatexText>{example.takeaway}</LatexText>
          </p>
        </div>
      )}

      {/* Dismiss button */}
      <button
        onClick={onDismiss}
        className="btn-primary w-full mt-4 text-sm flex items-center justify-center gap-2"
      >
        Got it, try the question
        <span className="material-symbols-outlined text-base">arrow_forward</span>
      </button>
    </div>
  );
}
