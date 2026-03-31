import React, { useState } from 'react';
import { aiService } from '../../services/aiService';
import LatexText from '../ui/LatexText';

export default function TutorMe({ concept = '' }) {
  const [input, setInput] = useState('');
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);
  const [asked, setAsked] = useState('');

  async function handleExplain(topic) {
    const q = topic || input.trim();
    if (!q) return;
    setLoading(true);
    setAsked(q);
    setExplanation('');
    try {
      const { explanation: exp } = await aiService.explain(q);
      setExplanation(exp);
    } catch (err) {
      setExplanation('Could not load explanation. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="mx-3 mt-2 rounded-xl overflow-hidden"
      style={{ border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(19,27,46,0.5)' }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <span className="material-symbols-outlined text-base text-primary">school</span>
        <span className="text-xs font-bold text-text-main uppercase tracking-widest">Tutor Me</span>
      </div>

      {/* Quick suggest from current concept */}
      {concept && !explanation && (
        <button
          onClick={() => handleExplain(concept)}
          className="w-full text-left px-4 py-2.5 text-xs text-text-muted hover:text-primary transition-colors flex items-center gap-2"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}
        >
          <span className="material-symbols-outlined text-sm">auto_awesome</span>
          Explain <span className="text-text-main truncate max-w-[120px]">{concept}</span>
        </button>
      )}

      {/* Input */}
      <div className="px-4 py-3 flex gap-2">
        <input
          className="flex-1 bg-transparent text-xs text-text-main placeholder-text-muted/40 outline-none border-b border-border/50 focus:border-primary pb-1 transition-colors"
          placeholder="Ask about any concept…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleExplain()}
        />
        <button
          onClick={() => handleExplain()}
          disabled={!input.trim() || loading}
          className="text-primary/70 hover:text-primary transition-colors disabled:opacity-30 flex-shrink-0"
        >
          <span className="material-symbols-outlined text-base">send</span>
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="px-4 pb-3 flex items-center gap-2 text-xs text-text-muted">
          <span className="material-symbols-outlined text-sm animate-spin">progress_activity</span>
          Explaining {asked}…
        </div>
      )}

      {/* Explanation */}
      {explanation && !loading && (
        <div className="px-4 pb-4">
          <div className="text-[10px] text-primary/60 uppercase tracking-widest mb-2">{asked}</div>
          <div className="text-xs text-text-muted leading-relaxed max-h-48 overflow-y-auto pr-1">
            <LatexText>{explanation}</LatexText>
          </div>
          <button
            onClick={() => { setExplanation(''); setAsked(''); setInput(''); }}
            className="mt-2 text-[10px] text-text-muted/40 hover:text-text-muted transition-colors"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
