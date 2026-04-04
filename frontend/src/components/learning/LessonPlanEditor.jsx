import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { performanceService } from '../../services/performanceService';
import { useAuth } from '../../context/AuthContext';

function scoreColor(s) {
  if (s == null) return '#6b7a99';
  if (s < 50) return '#f87171';
  if (s < 70) return '#fbbf24';
  return '#34d399';
}

export default function LessonPlanEditor({ onClose }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const PLAN_KEY = `lesson_plan_${user?.id ?? 'guest'}`;
  const [allConcepts, setAllConcepts] = useState([]);
  const [plan, setPlan]               = useState([]); // ordered list of concept names
  const [loading, setLoading]         = useState(true);
  const [filter, setFilter]           = useState('');
  const [dragIdx, setDragIdx]         = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);

  useEffect(() => {
    performanceService.getConcepts().then((r) => {
      const list = (r.concepts || []).sort((a, b) => (a.avg_score ?? 100) - (b.avg_score ?? 100));
      setAllConcepts(list);

      // Load existing plan or default to AI order
      try {
        const saved = JSON.parse(localStorage.getItem(PLAN_KEY) || 'null');
        if (saved && saved.length > 0) {
          setPlan(saved);
        } else {
          setPlan(list.map((c) => c.name));
        }
      } catch {
        setPlan(list.map((c) => c.name));
      }
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  function toggleInPlan(name) {
    setPlan((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  }

  function resetToAI() {
    setPlan([...allConcepts].sort((a, b) => (a.avg_score ?? 100) - (b.avg_score ?? 100)).map((c) => c.name));
  }

  function savePlan() {
    localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
  }

  function handleStartWithPlan() {
    savePlan();
    onClose?.();
    navigate('/study');
  }

  // Drag to reorder plan
  function handleDragStart(idx) { setDragIdx(idx); }
  function handleDragOver(e, idx) { e.preventDefault(); setDragOverIdx(idx); }
  function handleDrop(idx) {
    if (dragIdx == null || dragIdx === idx) { setDragIdx(null); setDragOverIdx(null); return; }
    const next = [...plan];
    const [item] = next.splice(dragIdx, 1);
    next.splice(idx, 0, item);
    setPlan(next);
    setDragIdx(null);
    setDragOverIdx(null);
  }

  const filteredConcepts = filter.trim()
    ? allConcepts.filter((c) => c.name.toLowerCase().includes(filter.toLowerCase()))
    : allConcepts;

  const planSet = new Set(plan);

  return (
    <div className="fixed inset-0 z-50 flex" style={{ background: 'var(--overlay-mid)' }} onClick={onClose}>
      {/* Slide-in panel from right */}
      <div
        className="ml-auto h-full w-full max-w-md flex flex-col overflow-hidden"
        style={{ background: 'var(--surface)', borderLeft: '1px solid var(--card-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5" style={{ borderBottom: '1px solid var(--card-border)' }}>
          <div>
            <h2 className="text-base font-bold text-text-main">Edit Lesson Plan</h2>
            <p className="text-xs text-text-muted/50 mt-0.5">Toggle and reorder concepts for your next session</p>
          </div>
          <button onClick={onClose} className="text-text-muted/40 hover:text-text-muted transition-colors">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl text-primary/40 animate-spin">progress_activity</span>
          </div>
        ) : (
          <>
            {/* Session order — draggable plan */}
            <div className="px-6 pt-4 pb-2">
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] text-text-muted/50 uppercase tracking-widest">Session Order ({plan.length} selected)</p>
                <button onClick={resetToAI} className="text-[10px] text-primary/60 hover:text-primary transition-colors flex items-center gap-1">
                  <span className="material-symbols-outlined" style={{ fontSize: 12 }}>restart_alt</span>
                  Reset to AI order
                </button>
              </div>
              <div className="space-y-1 max-h-44 overflow-y-auto pr-1">
                {plan.length === 0 && (
                  <p className="text-xs text-text-muted/40 italic py-2">No concepts selected</p>
                )}
                {plan.map((name, idx) => {
                  const concept = allConcepts.find((c) => c.name === name);
                  return (
                    <div
                      key={name}
                      draggable
                      onDragStart={() => handleDragStart(idx)}
                      onDragOver={(e) => handleDragOver(e, idx)}
                      onDrop={() => handleDrop(idx)}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg transition-colors"
                      style={{
                        background: dragOverIdx === idx ? 'rgba(99,102,241,0.10)' : 'var(--surface-hi)',
                        border: `1px solid ${dragOverIdx === idx ? 'rgba(99,102,241,0.3)' : 'var(--card-border)'}`,
                        cursor: 'grab',
                        opacity: dragIdx === idx ? 0.4 : 1,
                      }}
                    >
                      <span className="material-symbols-outlined text-sm text-text-muted/30">drag_indicator</span>
                      <span className="text-xs text-text-main flex-1 truncate">{name}</span>
                      {concept && (
                        <span className="text-[10px] font-bold flex-shrink-0" style={{ color: scoreColor(concept.avg_score) }}>
                          {concept.avg_score != null ? `${Math.round(concept.avg_score)}%` : '—'}
                        </span>
                      )}
                      <button
                        onClick={() => toggleInPlan(name)}
                        className="text-text-muted/30 hover:text-red-400 transition-colors flex-shrink-0"
                      >
                        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>remove_circle</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* All concepts — toggle in/out */}
            <div className="px-6 py-2 flex-1 overflow-hidden flex flex-col" style={{ borderTop: '1px solid var(--card-border)' }}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] text-text-muted/50 uppercase tracking-widest">All Concepts</p>
              </div>
              <input
                className="input-underline text-xs mb-3"
                placeholder="Filter concepts…"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
              <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                {filteredConcepts.map((c) => {
                  const inPlan = planSet.has(c.name);
                  return (
                    <button
                      key={c.name}
                      onClick={() => toggleInPlan(c.name)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors"
                      style={{ background: inPlan ? 'rgba(99,102,241,0.08)' : 'var(--surface-hi)', border: `1px solid ${inPlan ? 'rgba(99,102,241,0.2)' : 'var(--card-border)'}` }}
                    >
                      <div className="w-4 h-4 rounded flex items-center justify-center flex-shrink-0"
                        style={{ background: inPlan ? 'rgba(99,102,241,0.6)' : 'var(--surface-top)', border: '1px solid rgba(99,102,241,0.3)' }}>
                        {inPlan && <span className="material-symbols-outlined text-white" style={{ fontSize: 11 }}>check</span>}
                      </div>
                      <span className="text-xs text-text-main flex-1 truncate">{c.name}</span>
                      <span className="text-[10px] font-bold flex-shrink-0" style={{ color: scoreColor(c.avg_score) }}>
                        {c.avg_score != null ? `${Math.round(c.avg_score)}%` : '—'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="px-6 py-4 flex flex-col gap-2" style={{ borderTop: '1px solid var(--card-border)' }}>
              <button className="btn-primary py-2.5 text-sm flex items-center justify-center gap-2" onClick={handleStartWithPlan} disabled={plan.length === 0}>
                <span className="material-symbols-outlined text-base">play_arrow</span>
                Start with this plan
              </button>
              <button className="btn-outline py-2 text-sm" onClick={() => { savePlan(); onClose?.(); }}>
                Save plan
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
