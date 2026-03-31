import React, { useState, useEffect, useRef } from 'react';
import { aiService } from '../../services/aiService';

export default function ModelSelector() {
  const [models, setModels] = useState([]);
  const [active, setActive] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    aiService.getModels().then((r) => {
      setModels(r.models || []);
      setActive(r.active || '');
    }).catch(() => {});
  }, []);

  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  async function handleSelect(id) {
    setOpen(false);
    if (id === active) return;
    setSaving(true);
    try {
      await aiService.setModel(id);
      setActive(id);
    } catch (err) {
      console.error('Model switch failed', err);
    } finally {
      setSaving(false);
    }
  }

  if (models.length === 0) return null;

  const activeLabel = models.find((m) => m.id === active)?.label || active;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 text-xs text-text-muted/60 hover:text-text-muted transition-colors"
        title="Switch AI model"
      >
        <div className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0" style={{ opacity: saving ? 0.4 : 1 }} />
        <span className="hidden sm:inline">{activeLabel}</span>
        <span className="material-symbols-outlined text-sm">expand_more</span>
      </button>

      {open && (
        <div
          className="absolute right-0 bottom-full mb-2 w-52 rounded-xl overflow-hidden z-50"
          style={{ background: '#0f172a', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}
        >
          <div className="px-3 py-2 text-[10px] text-text-muted/50 uppercase tracking-widest" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            AI Model
          </div>
          {models.map((m) => (
            <button
              key={m.id}
              onClick={() => handleSelect(m.id)}
              className="w-full text-left flex items-center gap-2.5 px-3 py-2.5 text-xs transition-colors hover:bg-white/5"
              style={{ color: m.id === active ? '#c0c1ff' : 'rgba(160,174,192,0.7)' }}
            >
              {m.id === active
                ? <span className="material-symbols-outlined text-sm text-primary">radio_button_checked</span>
                : <span className="material-symbols-outlined text-sm text-text-muted/30">radio_button_unchecked</span>
              }
              {m.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
