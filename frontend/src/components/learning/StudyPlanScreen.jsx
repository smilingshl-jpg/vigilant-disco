import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { performanceService } from '../../services/performanceService';
import { aiService } from '../../services/aiService';

function scoreColor(score) {
  if (score == null) return '#6b7a99';
  if (score < 50) return '#f87171';
  if (score < 70) return '#fbbf24';
  return '#34d399';
}

function scoreLabel(score) {
  if (score == null) return 'No data';
  if (score < 50) return 'Weak';
  if (score < 70) return 'Review';
  return 'Strong';
}

function scoreIcon(score) {
  if (score == null) return 'help';
  if (score < 50) return 'priority_high';
  if (score < 70) return 'arrow_downward';
  return 'check_circle';
}

export default function StudyPlanScreen({ onStart }) {
  const navigate = useNavigate();
  const [concepts, setConcepts] = useState([]);
  const [plan, setPlan] = useState([]);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [loadingConcepts, setLoadingConcepts] = useState(true);
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [noDocs, setNoDocs] = useState(false);

  useEffect(() => {
    performanceService.getConcepts()
      .then((r) => {
        const list = r.concepts || [];
        if (list.length === 0) { setNoDocs(true); setLoadingConcepts(false); return; }
        const sorted = [...list].sort((a, b) => (a.avg_score ?? 100) - (b.avg_score ?? 100));
        setConcepts(sorted);
        setSelected(sorted[0]);
        setLoadingConcepts(false);
        // Generate AI plan
        setLoadingPlan(true);
        aiService.studyPlan(sorted.slice(0, 10).map((c) => ({
          name: c.name,
          avg_score: c.avg_score,
          difficulty_level: c.difficulty_level,
          attempt_count: c.attempt_count,
        }))).then((r) => setPlan(r.plan || [])).catch(() => {}).finally(() => setLoadingPlan(false));
      })
      .catch(() => { setNoDocs(true); setLoadingConcepts(false); });
  }, []);

  const filteredConcepts = search.trim()
    ? concepts.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
    : concepts;

  const planEntry = plan.find((p) => p.concept === selected?.name);

  function handleStart() {
    const concept = search.trim() && !concepts.find((c) => c.name === search.trim())
      ? search.trim()
      : selected?.name || search.trim() || 'General knowledge';
    const tac = planEntry?.suggestedTac || 'K';
    const diff = planEntry?.suggestedDifficulty || selected?.difficulty_level || 2;
    onStart(concept, tac, diff);
  }

  if (loadingConcepts) {
    return (
      <div className="rounded-2xl p-8 space-y-4" style={{ background: 'rgba(19,27,46,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="skeleton h-4 w-40 rounded-full" />
        <div className="skeleton h-3 w-56 rounded-full" />
        <div className="space-y-2 mt-4">
          {[1,2,3].map((i) => <div key={i} className="skeleton h-12 rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (noDocs) {
    return (
      <div className="rounded-2xl p-10 text-center" style={{ background: 'rgba(19,27,46,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}>
        <span className="material-symbols-outlined text-primary/40 block mb-3" style={{ fontSize: 44, fontVariationSettings: "'FILL' 0, 'wght' 200" }}>
          school
        </span>
        <p className="font-display text-xl text-text-main italic mb-2">No study material yet</p>
        <p className="text-text-muted text-sm mb-5">Upload notes to get a personalized study plan.</p>
        <button className="btn-outline text-sm mb-4" onClick={() => navigate('/upload')}>
          Upload notes
        </button>
        <p className="text-text-muted/50 text-xs mb-2">Or study any topic now:</p>
        <input
          className="input-underline text-sm max-w-xs mx-auto w-full mb-4"
          placeholder="Enter a topic…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search.trim() && handleStart()}
        />
        {search.trim() && (
          <button className="btn-primary flex items-center gap-2 mx-auto" onClick={handleStart}>
            <span className="material-symbols-outlined text-base">play_arrow</span>
            Start studying
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl p-6 animate-fade-in" style={{ background: 'rgba(19,27,46,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}>
      {/* Header */}
      <div className="mb-5">
        <p className="sidebar-label mb-0.5">Personalized</p>
        <h2 className="font-display text-2xl text-text-main italic">Your Study Plan</h2>
        <p className="text-text-muted text-sm font-body mt-1">Based on your performance — weakest areas first.</p>
      </div>

      {/* Concept list */}
      <div className="space-y-2 mb-4">
        {loadingPlan
          ? [1,2,3].map((i) => <div key={i} className="skeleton h-14 rounded-xl" />)
          : (filteredConcepts.length > 0 ? filteredConcepts : concepts).slice(0, 5).map((c) => {
              const entry = plan.find((p) => p.concept === c.name);
              const score = c.avg_score;
              const color = scoreColor(score);
              const isSelected = selected?.name === c.name;
              return (
                <button
                  key={c.name}
                  onClick={() => setSelected(c)}
                  className="w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl transition-all"
                  style={{
                    background: isSelected ? 'rgba(99,102,241,0.12)' : 'rgba(255,255,255,0.02)',
                    border: `1px solid ${isSelected ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.05)'}`,
                  }}
                >
                  <span className="material-symbols-outlined text-base flex-shrink-0" style={{ color, fontSize: 18, fontVariationSettings: "'FILL' 1" }}>
                    {scoreIcon(score)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-text-main font-medium truncate">{c.name}</div>
                    {entry && !loadingPlan && (
                      <div className="text-[11px] text-text-muted/60 truncate">{entry.reason}</div>
                    )}
                  </div>
                  <div className="flex-shrink-0 text-right">
                    <div className="text-xs font-bold" style={{ color }}>
                      {score != null ? `${Math.round(score)}%` : '—'}
                    </div>
                    <div className="text-[10px] text-text-muted/40">{scoreLabel(score)}</div>
                  </div>
                </button>
              );
            })}
      </div>

      {/* Search / custom topic */}
      <div className="mb-5">
        <p className="text-[10px] text-text-muted/50 uppercase tracking-widest mb-1.5">Or study something else</p>
        <input
          className="input-underline text-sm w-full"
          placeholder="Search concepts or enter any topic…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            const match = concepts.find((c) => c.name.toLowerCase() === e.target.value.toLowerCase());
            if (match) setSelected(match);
          }}
        />
      </div>

      {/* Suggestion card */}
      {(selected || search.trim()) && (
        <div className="mb-5 px-4 py-3 rounded-xl" style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.15)' }}>
          <p className="text-xs font-bold text-primary/80 mb-1">
            {search.trim() && !concepts.find((c) => c.name === search.trim()) ? search.trim() : selected?.name}
          </p>
          {planEntry ? (
            <div className="flex gap-4 text-[11px] text-text-muted">
              <span>Suggested: <span className="text-text-main font-medium">{{ K:'Knowledge', A:'Application', T:'Thinking', C:'Communication' }[planEntry.suggestedTac]}</span></span>
              <span>Difficulty: <span className="text-text-main font-medium">{planEntry.suggestedDifficulty}/5</span></span>
            </div>
          ) : (
            <p className="text-[11px] text-text-muted/60">Defaults: Knowledge · Difficulty 2</p>
          )}
        </div>
      )}

      {/* Start button */}
      <button
        className="btn-primary w-full flex items-center justify-center gap-2"
        onClick={handleStart}
        disabled={!selected && !search.trim()}
      >
        <span className="material-symbols-outlined text-base">play_arrow</span>
        Start Session
      </button>
    </div>
  );
}
