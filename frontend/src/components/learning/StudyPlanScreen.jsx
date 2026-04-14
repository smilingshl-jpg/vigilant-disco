import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { performanceService } from '../../services/performanceService';
import { uploadService } from '../../services/uploadService';
import { aiService } from '../../services/aiService';
import { useAuth } from '../../context/AuthContext';

function scoreColor(s) {
  if (s == null) return '#6b7a99';
  if (s < 50) return '#f87171';
  if (s < 70) return '#fbbf24';
  return '#34d399';
}
function scoreLabel(s) {
  if (s == null) return 'No data';
  if (s < 50) return 'Weak';
  if (s < 70) return 'Review';
  return 'Strong';
}
function scoreIcon(s) {
  if (s == null) return 'help';
  if (s < 50) return 'priority_high';
  if (s < 70) return 'arrow_downward';
  return 'check_circle';
}
function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function StudyPlanScreen({ onStart, onResume }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const userId = user?.id ?? 'guest';
  const SESSION_KEY = `study_sessions_${userId}`;
  const PLAN_KEY = `lesson_plan_${userId}`;
  const [allConcepts, setAllConcepts]   = useState([]);
  const [docSubjectMap, setDocSubjectMap] = useState({});
  const [docNameMap, setDocNameMap]     = useState({}); // document_id → file_name
  const [subjects, setSubjects]         = useState([]);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [concepts, setConcepts]         = useState([]);
  const [plan, setPlan]                 = useState([]);
  const [selected, setSelected]         = useState(new Set());
  const [search, setSearch]             = useState('');
  const [loadingConcepts, setLoadingConcepts] = useState(true);
  const [loadingPlan, setLoadingPlan]   = useState(false);
  const [noDocs, setNoDocs]             = useState(false);
  const [savedSessions, setSavedSessions] = useState([]);

  // Mixed bag state
  const [mixedBagMode, setMixedBagMode] = useState(false);
  const [folders, setFolders]           = useState([]);
  const [selectedFolder, setSelectedFolder] = useState('');

  // Custom plan from lesson plan editor
  const [customPlan, setCustomPlan]     = useState(null);

  // Document preview panel state
  const [previewDocId, setPreviewDocId]   = useState(null);
  const [docContentCache, setDocContentCache] = useState({});
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    try {
      const sessions = JSON.parse(localStorage.getItem(SESSION_KEY) || '[]');
      setSavedSessions(sessions.filter((s) => !s.completed && s.log?.length > 0).slice(0, 3));
    } catch {}

    try {
      const lp = JSON.parse(localStorage.getItem(PLAN_KEY) || 'null');
      if (lp && lp.length > 0) setCustomPlan(lp);
    } catch {}

    uploadService.list().then((r) => {
      const docs = (r.documents || []).filter((d) => d.status === 'done');

      const subjectMap = {};
      const nameMap = {};
      docs.forEach((d) => {
        subjectMap[d.id] = d.subject || null;
        nameMap[d.id] = d.file_name || 'Untitled';
      });
      setDocSubjectMap(subjectMap);
      setDocNameMap(nameMap);

      const subjectSet = new Set();
      docs.forEach((d) => {
        if (d.subject) {
          const top = d.subject.split('/')[0].trim();
          if (top) subjectSet.add(top);
        }
      });
      setSubjects([...subjectSet].sort());

      const folderSet = new Set();
      docs.forEach((d) => {
        if (d.subject) {
          const segs = d.subject.split('/').map((s) => s.trim()).filter(Boolean);
          segs.forEach((_, i) => folderSet.add(segs.slice(0, i + 1).join('/')));
        }
      });
      setFolders([...folderSet].sort().map((p) => ({
        name: p.split('/').pop(),
        path: p,
        depth: p.split('/').length - 1,
      })));
    }).catch(() => {});

    performanceService.getConcepts()
      .then((r) => {
        const list = r.concepts || [];
        if (list.length === 0) { setNoDocs(true); setLoadingConcepts(false); return; }

        let sorted;
        if (customPlan) {
          const nameSet = new Map(list.map((c) => [c.name, c]));
          sorted = customPlan.map((name) => nameSet.get(name)).filter(Boolean);
          list.forEach((c) => { if (!customPlan.includes(c.name)) sorted.push(c); });
        } else {
          sorted = [...list].sort((a, b) => (a.avg_score ?? 100) - (b.avg_score ?? 100));
        }

        setAllConcepts(sorted);
        setConcepts(sorted);
        if (sorted.length > 0) setSelected(new Set([sorted[0].name]));
        setLoadingConcepts(false);

        setLoadingPlan(true);
        aiService.studyPlan(sorted.slice(0, 10).map((c) => ({
          name: c.name, avg_score: c.avg_score, difficulty_level: c.difficulty_level, attempt_count: c.attempt_count,
        }))).then((r) => setPlan(r.plan || [])).catch(() => {}).finally(() => setLoadingPlan(false));
      })
      .catch(() => { setNoDocs(true); setLoadingConcepts(false); });
  }, []);

  useEffect(() => {
    if (!selectedSubject) {
      setConcepts(allConcepts);
      if (allConcepts.length > 0) setSelected(new Set([allConcepts[0].name]));
      return;
    }
    const filtered = allConcepts.filter((c) => {
      const subj = docSubjectMap[c.document_id] || '';
      return subj.split('/')[0].trim() === selectedSubject;
    });
    setConcepts(filtered.length > 0 ? filtered : allConcepts);
    const first = filtered[0] || allConcepts[0];
    if (first) setSelected(new Set([first.name]));

    const pool = filtered.length > 0 ? filtered : allConcepts;
    setLoadingPlan(true);
    setPlan([]);
    aiService.studyPlan(pool.slice(0, 10).map((c) => ({
      name: c.name, avg_score: c.avg_score, difficulty_level: c.difficulty_level, attempt_count: c.attempt_count,
    }))).then((r) => setPlan(r.plan || [])).catch(() => {}).finally(() => setLoadingPlan(false));
  }, [selectedSubject, docSubjectMap, allConcepts]);

  // Fetch document content when preview opens (cached)
  useEffect(() => {
    if (!previewDocId || docContentCache[previewDocId] !== undefined) return;
    setPreviewLoading(true);
    uploadService.getContent(previewDocId)
      .then((doc) => {
        setDocContentCache((prev) => ({ ...prev, [previewDocId]: doc?.text_content || '' }));
      })
      .catch(() => {
        setDocContentCache((prev) => ({ ...prev, [previewDocId]: null }));
      })
      .finally(() => setPreviewLoading(false));
  }, [previewDocId]);

  function toggleConcept(name) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(name)) { if (next.size > 1) next.delete(name); }
      else next.add(name);
      return next;
    });
  }

  const filteredConcepts = search.trim()
    ? concepts.filter((c) => c.name.toLowerCase().includes(search.toLowerCase()))
    : concepts;

  // Group concepts by document
  const docGroups = {};
  filteredConcepts.forEach((c) => {
    const docId = c.document_id || '__none__';
    if (!docGroups[docId]) {
      docGroups[docId] = {
        docId,
        docName: docId !== '__none__' ? (docNameMap[docId] || 'Untitled Document') : 'General Topics',
        subject: docSubjectMap[docId] || null,
        concepts: [],
      };
    }
    docGroups[docId].concepts.push(c);
  });
  const groupList = Object.values(docGroups);

  const firstSelected = [...selected][0];
  const planEntry = plan.find((p) => p.concept === firstSelected);

  function handleStart() {
    if (mixedBagMode) {
      const pool = concepts.map((c) => c.name);
      const tac = 'M';
      const diff = Math.max(1, Math.min(5, planEntry?.suggestedDifficulty || 2));
      onStart(pool, tac, diff);
      return;
    }

    const conceptList = search.trim() && ![...selected].includes(search.trim())
      ? [search.trim(), ...[...selected]]
      : [...selected];
    if (conceptList.length === 0) return;

    const tac = planEntry?.suggestedTac || 'K';
    const rawDiff = planEntry?.suggestedDifficulty || concepts.find((c) => c.name === firstSelected)?.difficulty_level || 2;
    const diff = Math.max(1, Math.min(5, Math.round(rawDiff)));
    onStart(conceptList, tac, diff);
  }

  if (loadingConcepts) {
    return (
      <div className="rounded-2xl p-8 space-y-4" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
        <div className="skeleton h-4 w-40 rounded-full" />
        <div className="skeleton h-3 w-56 rounded-full" />
        <div className="space-y-2 mt-4">{[1,2,3].map((i) => <div key={i} className="skeleton h-12 rounded-xl" />)}</div>
      </div>
    );
  }

  if (noDocs) {
    return (
      <div className="rounded-2xl p-10 text-center" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
        <span className="material-symbols-outlined text-primary/40 block mb-3" style={{ fontSize: 44, fontVariationSettings: "'FILL' 0, 'wght' 200" }}>school</span>
        <p className="font-display text-xl text-text-main italic mb-2">No study material yet</p>
        <p className="text-text-muted text-sm mb-5">Upload notes to get a personalized study plan.</p>
        <button className="btn-outline text-sm mb-4" onClick={() => navigate('/upload')}>Upload notes</button>
        <p className="text-text-muted/50 text-xs mb-2">Or study any topic now:</p>
        <input className="input-underline text-sm max-w-xs mx-auto w-full mb-4" placeholder="Enter a topic…"
          value={search} onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && search.trim() && onStart([search.trim()], 'K', 2)} />
        {search.trim() && (
          <button className="btn-primary flex items-center gap-2 mx-auto" onClick={() => onStart([search.trim()], 'K', 2)}>
            <span className="material-symbols-outlined text-base">play_arrow</span>Start studying
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex gap-4 items-start">
      {/* ── Main card ─────────────────────────────────────────────── */}
      <div
        className="rounded-2xl p-6 animate-fade-in"
        style={{
          background: 'var(--card-bg)',
          border: '1px solid var(--card-border)',
          flex: previewDocId ? '1 1 0%' : '1 1 auto',
          minWidth: 0,
        }}
      >
        {/* ── Resume banner ──────────────────────────────────────── */}
        {savedSessions.length > 0 && (
          <div className="mb-5 space-y-2">
            <p className="text-[10px] text-text-muted/50 uppercase tracking-widest">Resume Session</p>
            {savedSessions.map((s) => {
              const avg = s.log.length ? Math.round(s.log.reduce((acc, l) => acc + l.score, 0) / s.log.length) : 0;
              return (
                <div key={s.id} className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.15)' }}>
                  <span className="material-symbols-outlined text-base text-primary/60">history</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-text-main truncate">{s.concept}</div>
                    <div className="text-[10px] text-text-muted/50">{s.log.length} Qs · {avg}% avg · {formatDate(s.startedAt)}</div>
                  </div>
                  <button className="btn-outline text-xs py-1 px-3 flex-shrink-0" onClick={() => onResume?.(s)}>Resume</button>
                  <button className="text-text-muted/30 hover:text-red-400 transition-colors flex-shrink-0"
                    onClick={() => {
                      const sessions = JSON.parse(localStorage.getItem(SESSION_KEY) || '[]').filter((x) => x.id !== s.id);
                      localStorage.setItem(SESSION_KEY, JSON.stringify(sessions));
                      setSavedSessions((prev) => prev.filter((x) => x.id !== s.id));
                    }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 14 }}>close</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* ── Subject picker ─────────────────────────────────────── */}
        {subjects.length > 0 && (
          <div className="mb-5">
            <p className="text-[10px] text-text-muted/50 uppercase tracking-widest mb-2">
              <span className="material-symbols-outlined align-middle mr-1" style={{ fontSize: 12 }}>folder</span>
              Subject
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setSelectedSubject(null)}
                className="text-xs px-3 py-1.5 rounded-full transition-colors font-medium"
                style={{
                  background: !selectedSubject ? 'rgba(99,102,241,0.18)' : 'var(--surface-hi)',
                  color: !selectedSubject ? 'var(--primary)' : 'var(--text-muted)',
                  border: `1px solid ${!selectedSubject ? 'rgba(99,102,241,0.4)' : 'var(--card-border)'}`,
                }}
              >All subjects</button>
              {subjects.map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedSubject(s === selectedSubject ? null : s)}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full transition-colors font-medium"
                  style={{
                    background: selectedSubject === s ? 'rgba(99,102,241,0.18)' : 'var(--surface-hi)',
                    color: selectedSubject === s ? 'var(--primary)' : 'var(--text-muted)',
                    border: `1px solid ${selectedSubject === s ? 'rgba(99,102,241,0.4)' : 'var(--card-border)'}`,
                  }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 12, fontVariationSettings: "'FILL' 1" }}>
                    {selectedSubject === s ? 'folder_open' : 'folder'}
                  </span>
                  {s}
                </button>
              ))}
            </div>
            {selectedSubject && (
              <p className="text-[10px] text-text-muted/40 mt-1.5">
                Showing concepts from <span className="text-primary/60">{selectedSubject}</span> documents
              </p>
            )}
          </div>
        )}

        {/* ── Header ─────────────────────────────────────────────── */}
        <div className="mb-5 flex items-start justify-between">
          <div>
            <p className="sidebar-label mb-0.5">Personalized</p>
            <h2 className="font-display text-2xl text-text-main italic">Your Study Plan</h2>
            <p className="text-text-muted text-sm font-body mt-1">Weakest areas first. Click to select multiple.</p>
          </div>
          {customPlan && (
            <button className="text-[10px] text-primary/60 hover:text-primary transition-colors flex items-center gap-1" onClick={() => navigate('/')}>
              <span className="material-symbols-outlined" style={{ fontSize: 12 }}>edit</span>
              Custom plan
            </button>
          )}
        </div>

        {/* ── Mixed Bag card ─────────────────────────────────────── */}
        <button
          onClick={() => setMixedBagMode((v) => !v)}
          className="w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl mb-2 transition-all"
          style={{
            background: mixedBagMode ? 'rgba(99,102,241,0.12)' : 'var(--surface-hi)',
            border: `1px solid ${mixedBagMode ? 'rgba(99,102,241,0.5)' : 'var(--card-border)'}`,
          }}
        >
          <span className="material-symbols-outlined text-base flex-shrink-0" style={{ color: mixedBagMode ? '#6366f1' : 'rgba(107,122,153,0.6)', fontVariationSettings: "'FILL' 1" }}>shuffle</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-text-main">Mixed Bag</div>
            <div className="text-[11px] text-text-muted/60">All topics · weak concepts weighted higher</div>
          </div>
          {mixedBagMode && <span className="material-symbols-outlined text-primary text-sm">check_circle</span>}
        </button>

        {/* Mixed bag folder picker */}
        {mixedBagMode && folders.length > 0 && (
          <div className="mb-3 px-1">
            <p className="text-[10px] text-text-muted/50 uppercase tracking-widest mb-1.5">Filter by folder (optional)</p>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setSelectedFolder('')}
                className="text-xs px-3 py-1 rounded-full transition-colors"
                style={{ background: !selectedFolder ? 'rgba(99,102,241,0.15)' : 'var(--surface-hi)', color: !selectedFolder ? 'var(--primary)' : 'var(--text-muted)', border: '1px solid var(--card-border)' }}
              >All</button>
              {folders.map((f) => (
                <button
                  key={f.path}
                  onClick={() => setSelectedFolder(f.path === selectedFolder ? '' : f.path)}
                  className="flex items-center gap-1 text-xs px-3 py-1 rounded-full transition-colors"
                  style={{ marginLeft: f.depth * 10, background: selectedFolder === f.path ? 'rgba(99,102,241,0.15)' : 'var(--surface-hi)', color: selectedFolder === f.path ? 'var(--primary)' : 'var(--text-muted)', border: '1px solid var(--card-border)' }}
                >
                  {f.depth > 0 && <span className="material-symbols-outlined" style={{ fontSize: 10 }}>subdirectory_arrow_right</span>}
                  {f.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Concept list grouped by document ───────────────────── */}
        {!mixedBagMode && (
          <>
            <div className="space-y-4 mb-4">
              {loadingPlan
                ? [1,2,3].map((i) => <div key={i} className="skeleton h-14 rounded-xl" />)
                : groupList.map((group) => (
                  <div key={group.docId}>
                    {/* Document section header */}
                    <div className="flex items-center gap-2 px-1 py-1.5 mb-1.5">
                      <span className="material-symbols-outlined text-text-muted/40 flex-shrink-0" style={{ fontSize: 14, fontVariationSettings: "'FILL' 1" }}>
                        {group.docId !== '__none__' ? 'description' : 'lightbulb'}
                      </span>
                      <span className="text-[11px] text-text-muted/60 font-medium truncate flex-1 min-w-0">
                        {group.docName}
                        {group.subject && <span className="text-text-muted/30 ml-1">· {group.subject}</span>}
                      </span>
                      <span className="text-[10px] text-text-muted/30 flex-shrink-0">{group.concepts.length}</span>
                      {group.docId !== '__none__' && (
                        <button
                          onClick={() => setPreviewDocId(previewDocId === group.docId ? null : group.docId)}
                          className="flex-shrink-0 p-0.5 rounded transition-colors hover:text-primary"
                          title="Preview document"
                          style={{ color: previewDocId === group.docId ? 'var(--primary)' : 'rgba(107,122,153,0.4)' }}
                        >
                          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                            {previewDocId === group.docId ? 'visibility_off' : 'visibility'}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Concepts under this document */}
                    <div className="space-y-1.5 pl-2">
                      {group.concepts.map((c) => {
                        const entry = plan.find((p) => p.concept === c.name);
                        const color = scoreColor(c.avg_score);
                        const isSelected = selected.has(c.name);
                        return (
                          <button
                            key={c.name}
                            onClick={() => toggleConcept(c.name)}
                            className="w-full text-left flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all"
                            style={{
                              background: isSelected ? 'rgba(99,102,241,0.10)' : 'var(--surface-hi)',
                              border: `1px solid ${isSelected ? 'rgba(99,102,241,0.4)' : 'var(--card-border)'}`,
                            }}
                          >
                            <span className="material-symbols-outlined flex-shrink-0" style={{ color, fontSize: 16, fontVariationSettings: "'FILL' 1" }}>
                              {scoreIcon(c.avg_score)}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="text-sm text-text-main font-medium truncate">{c.name}</div>
                              {entry && !loadingPlan && (
                                <div className="text-[11px] text-text-muted/60 truncate">{entry.reason}</div>
                              )}
                              {c.attempt_count > 0 && (
                                <div className="text-[10px] text-text-muted/30">{c.attempt_count} attempt{c.attempt_count !== 1 ? 's' : ''}</div>
                              )}
                            </div>
                            <div className="flex-shrink-0 flex items-center gap-2">
                              <div className="text-right">
                                <div className="text-xs font-bold" style={{ color }}>{c.avg_score != null ? `${Math.round(c.avg_score)}%` : '—'}</div>
                                <div className="text-[10px] text-text-muted/40">{scoreLabel(c.avg_score)}</div>
                              </div>
                              <div className="w-4 h-4 rounded flex items-center justify-center flex-shrink-0" style={{ background: isSelected ? 'rgba(99,102,241,0.6)' : 'var(--surface-top)', border: '1px solid rgba(99,102,241,0.3)' }}>
                                {isSelected && <span className="material-symbols-outlined text-white" style={{ fontSize: 12 }}>check</span>}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
            </div>

            {/* Selected chips */}
            {selected.size > 1 && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {[...selected].map((name) => (
                  <span key={name} className="flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full"
                    style={{ background: 'rgba(99,102,241,0.15)', color: '#c0c1ff', border: '1px solid rgba(99,102,241,0.2)' }}>
                    {name}
                    <button onClick={() => toggleConcept(name)} className="hover:text-white transition-colors ml-0.5">
                      <span className="material-symbols-outlined" style={{ fontSize: 11 }}>close</span>
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Search / custom */}
            <div className="mb-5">
              <p className="text-[10px] text-text-muted/50 uppercase tracking-widest mb-1.5">Or study something else</p>
              <input className="input-underline text-sm w-full" placeholder="Search concepts or enter any topic…"
                value={search} onChange={(e) => {
                  setSearch(e.target.value);
                  const match = concepts.find((c) => c.name.toLowerCase() === e.target.value.toLowerCase());
                  if (match) setSelected(new Set([match.name]));
                }} />
            </div>

            {/* Suggestion card */}
            {(selected.size > 0 || search.trim()) && (
              <div className="mb-5 px-4 py-3 rounded-xl" style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.15)' }}>
                {selected.size > 1 ? (
                  <p className="text-xs text-text-muted/70">{selected.size} topics selected — questions will rotate between them, weighted by weakness.</p>
                ) : planEntry ? (
                  <>
                    <p className="text-xs font-bold text-primary/80 mb-1">{firstSelected}</p>
                    <div className="flex gap-4 text-[11px] text-text-muted">
                      <span>Suggested: <span className="text-text-main font-medium">{{ K:'Knowledge', T:'Thinking', A:'Application', C:'Communication' }[planEntry.suggestedTac] || planEntry.suggestedTac}</span></span>
                      <span>Difficulty: <span className="text-text-main font-medium">{planEntry.suggestedDifficulty}/5</span></span>
                    </div>
                    {planEntry.reason && <p className="text-[11px] text-text-muted/60 mt-1 italic">"{planEntry.reason}"</p>}
                  </>
                ) : (
                  <p className="text-[11px] text-text-muted/60">Defaults: Knowledge · Difficulty 2</p>
                )}
              </div>
            )}
          </>
        )}

        {/* ── Start button ───────────────────────────────────────── */}
        <button
          className="btn-primary w-full flex items-center justify-center gap-2"
          onClick={handleStart}
          disabled={!mixedBagMode && selected.size === 0 && !search.trim()}
        >
          <span className="material-symbols-outlined text-base">{mixedBagMode ? 'shuffle' : 'play_arrow'}</span>
          {mixedBagMode
            ? 'Start Mixed Bag'
            : selected.size > 1
            ? `Start Session (${selected.size} topics)`
            : 'Start Session'}
        </button>
      </div>

      {/* ── Document preview panel ─────────────────────────────── */}
      {previewDocId && (
        <div
          className="rounded-2xl animate-fade-in flex flex-col"
          style={{
            width: 360,
            flexShrink: 0,
            background: 'var(--card-bg)',
            border: '1px solid var(--card-border)',
            maxHeight: '80vh',
          }}
        >
          {/* Panel header */}
          <div className="flex items-center gap-2 px-4 py-3 border-b" style={{ borderColor: 'var(--card-border)' }}>
            <span className="material-symbols-outlined text-primary/60" style={{ fontSize: 16 }}>description</span>
            <span className="text-sm font-medium text-text-main truncate flex-1 min-w-0">
              {docNameMap[previewDocId] || 'Document'}
            </span>
            <button
              onClick={() => setPreviewDocId(null)}
              className="text-text-muted/40 hover:text-text-main transition-colors flex-shrink-0"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>close</span>
            </button>
          </div>

          {/* Panel content */}
          <div className="flex-1 overflow-y-auto p-4">
            {previewLoading ? (
              <div className="space-y-2">
                {[1,2,3,4,5].map((i) => <div key={i} className="skeleton h-3 rounded-full" style={{ width: `${60 + (i % 3) * 20}%` }} />)}
              </div>
            ) : docContentCache[previewDocId] == null ? (
              <p className="text-text-muted/50 text-sm text-center mt-8">Could not load document content.</p>
            ) : docContentCache[previewDocId] === '' ? (
              <p className="text-text-muted/50 text-sm text-center mt-8">No text content available.</p>
            ) : (
              <pre className="text-xs text-text-muted/80 whitespace-pre-wrap font-body leading-relaxed">
                {docContentCache[previewDocId]}
              </pre>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
