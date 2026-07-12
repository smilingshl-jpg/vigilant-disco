import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { aiService } from '../../services/aiService';
import LatexText from '../ui/LatexText';

export default function TutorMe({ concept = '' }) {
  const navigate = useNavigate();
  const [input, setInput] = useState('');
  const [history, setHistory] = useState([]); // [{asked, explanation}]
  const [loading, setLoading] = useState(false);
  const [currentQuery, setCurrentQuery] = useState('');
  const [collapsed, setCollapsed] = useState({});

  async function handleExplain(topic) {
    const q = topic || input.trim();
    if (!q) return;
    setLoading(true);
    setCurrentQuery(q);
    setInput('');
    try {
      const { explanation: exp, grounded } = await aiService.explain(q);
      setHistory((prev) => [{ asked: q, explanation: exp, grounded }, ...prev]);
    } catch (err) {
      setHistory((prev) => [{ asked: q, explanation: 'Could not load explanation. Please try again.' }, ...prev]);
    } finally {
      setLoading(false);
      setCurrentQuery('');
    }
  }

  function toggleCollapse(i) {
    setCollapsed((prev) => ({ ...prev, [i]: !prev[i] }));
  }

  return (
    <div
      className="mx-3 mt-2 rounded-xl overflow-hidden"
      style={{ border: '1px solid var(--card-border)', background: 'var(--card-bg)' }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid var(--card-border)' }}>
        <span className="material-symbols-outlined text-base text-primary">school</span>
        <span className="text-xs font-bold text-text-main uppercase tracking-widest">Tutor Me</span>
        {history.length > 0 && (
          <span className="ml-auto text-[10px] text-text-muted/40">{history.length} saved</span>
        )}
      </div>

      {/* Quick suggest from current concept */}
      {concept && (
        <button
          onClick={() => handleExplain(concept)}
          className="w-full text-left px-4 py-2.5 text-xs text-text-muted hover:text-primary transition-colors flex items-center gap-2"
          style={{ borderBottom: '1px solid var(--card-border)' }}
        >
          <span className="material-symbols-outlined text-sm">auto_awesome</span>
          Explain <span className="text-text-main truncate max-w-[120px]">{concept}</span>
        </button>
      )}

      {/* Input */}
      <div className="px-4 py-3 flex gap-2">
        <input
          className="flex-1 bg-transparent text-xs text-text-main outline-none border-b pb-1 transition-colors tutor-input"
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
          Explaining {currentQuery}…
        </div>
      )}

      {/* Saved history */}
      {history.length > 0 && (
        <div style={{ borderTop: '1px solid var(--card-border)' }}>
          {history.map((item, i) => (
            <div key={i} style={{ borderBottom: '1px solid var(--card-border)' }}>
              <button
                className="w-full flex items-center gap-2 px-4 py-2.5 text-left hover:bg-white/[0.02] transition-colors"
                onClick={() => toggleCollapse(i)}
              >
                <span className="material-symbols-outlined text-sm text-primary/50">
                  {collapsed[i] ? 'expand_more' : 'expand_less'}
                </span>
                <span className="text-xs font-medium text-text-main flex-1 truncate">{item.asked}</span>
              </button>
              {!collapsed[i] && (
                <div className="px-4 pb-3">
                  {item.grounded && (
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400/80 mb-1.5">
                      <span className="material-symbols-outlined text-xs leading-none">verified</span>
                      Sourced from your notes
                    </span>
                  )}
                  <div className="text-xs text-text-muted leading-relaxed max-h-48 overflow-y-auto pr-1">
                    <LatexText>{item.explanation}</LatexText>
                  </div>
                </div>
              )}
            </div>
          ))}
          <button
            onClick={() => setHistory([])}
            className="w-full text-[10px] text-text-muted/30 hover:text-text-muted/60 transition-colors py-2 text-center"
          >
            Clear history
          </button>
        </div>
      )}

      {/* Open full chat link */}
      <button
        onClick={() => navigate(concept ? `/chat?q=${encodeURIComponent(concept)}` : '/chat')}
        className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 text-[11px] text-primary/60 hover:text-primary transition-colors"
        style={{ borderTop: '1px solid var(--card-border)' }}
      >
        <span className="material-symbols-outlined text-sm">open_in_new</span>
        Open full AI Chat
      </button>
    </div>
  );
}
