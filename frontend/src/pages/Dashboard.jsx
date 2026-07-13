import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import LeftSidebar from '../components/layout/LeftSidebar';
import RightSidebar from '../components/layout/RightSidebar';
import LessonPlanEditor from '../components/learning/LessonPlanEditor';
import PageTransition from '../components/layout/PageTransition';
import AnimatedCounter from '../components/ui/AnimatedCounter';
import ConceptProgressBar from '../components/analytics/ConceptProgressBar';
import TACBreakdownBars from '../components/analytics/TACBreakdownBars';
import SkillRadar from '../components/analytics/SkillRadar';
import SkillHeatmap from '../components/analytics/SkillHeatmap';
import QuizHistoryList from '../components/analytics/QuizHistoryList';
import { performanceService } from '../services/performanceService';
import { uploadService } from '../services/uploadService';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/ui/Modal';

const ONBOARDING_STEPS = [
  { icon: 'upload_file', title: 'Upload your notes', text: 'Drop in PDFs, images, or text — concepts are extracted automatically.' },
  { icon: 'quiz', title: 'Start a study session', text: 'AI generates exam-quality questions from your own material, graded instantly.' },
  { icon: 'auto_awesome', title: 'Turn on Adaptive', text: 'The engine tracks your skill per concept and picks the right difficulty for you.' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [conceptCount, setConceptCount] = useState(0);
  const [showPlanEditor, setShowPlanEditor] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    performanceService.getStats()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));

    // First-visit welcome (Issue #12) — only when the profile explicitly says not onboarded
    authService.getProfile()
      .then((p) => { if (p.onboarded === false) setShowOnboarding(true); })
      .catch(() => {});

    uploadService.list().then((r) => {
      const docs = r.documents || [];
      setConceptCount(docs.filter((d) => d.status === 'done').length * 6);
    }).catch(() => {});
  }, []);

  // Lazy load heatmap + learning path on progress tab activation (V2 #10, V3 #7)
  const [heatmap, setHeatmap] = useState(null);
  const [learningPath, setLearningPath] = useState(null);
  useEffect(() => {
    if (tab === 'progress' && heatmap === null) {
      performanceService.getHeatmap()
        .then(setHeatmap)
        .catch(() => setHeatmap({ concepts: [] }));
      performanceService.getLearningPath()
        .then(setLearningPath)
        .catch(() => setLearningPath({ path: [] }));
    }
  }, [tab]);

  // Lazy load history on tab activation
  useEffect(() => {
    if (tab === 'history' && history === null) {
      performanceService.getHistory()
        .then((r) => setHistory(r.sessions || []))
        .catch((err) => {
          console.error('Failed to load history:', err);
          setHistory([]);
        });
    }
  }, [tab]);

  const weakConcepts = stats?.by_concept
    ?.sort((a, b) => a.avg_score - b.avg_score)
    .slice(0, 5) || [];

  const topWeak = weakConcepts[0];
  const avgDifficulty = Math.round(stats?.overall?.avg_score
    ? 5 - (stats.overall.avg_score / 100) * 4
    : 3);
  const focusPercent = topWeak ? Math.round(100 - topWeak.avg_score) : 20;
  const displayConcepts = loading ? 0 : (conceptCount || weakConcepts.length);

  // Get top TAC type
  const byTacEntries = stats?.by_tac ? Object.entries(stats.by_tac) : [];
  const topTac = byTacEntries.length > 0 ? byTacEntries.sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))[0]?.[0] : '—';
  const tacLabels = { K: 'Knowledge', A: 'Application', T: 'Thinking', C: 'Communication' };

  const tabsList = ['overview', 'progress', 'history'];

  return (
    <>
    <DashboardLayout
      left={<LeftSidebar mode="dashboard" />}
      right={<RightSidebar mode="resource" />}
      center={
        <PageTransition>
          <div className="flex flex-col min-h-full px-8 py-12">

            {/* Tab bar */}
            <div
              className="flex gap-2 mb-8 self-center px-1 py-1 rounded-xl"
              style={{
                background: 'var(--surface-hi)',
                borderRadius: '12px',
                padding: '4px',
              }}
            >
              {tabsList.map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="px-5 py-2 rounded-lg text-sm font-medium transition-all"
                  style={{
                    background: tab === t ? 'var(--surface)' : 'transparent',
                    color: tab === t ? 'var(--text-main)' : 'var(--text-muted)',
                    boxShadow: tab === t ? 'inset 0 0 0 1px var(--card-border)' : 'none',
                    transition: 'all 160ms cubic-bezier(0.16,1,0.3,1)',
                    cursor: 'pointer',
                  }}
                >
                  {t === 'overview' && 'Overview'}
                  {t === 'progress' && 'Progress'}
                  {t === 'history' && 'History'}
                </button>
              ))}
            </div>

            {/* Overview tab */}
            {tab === 'overview' && (
              <div className="flex flex-col items-center justify-center flex-1">
                {/* Session card */}
                <div
                  className="panel relative max-w-lg w-full text-center p-10"
                  style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) both' }}
                >
                  {/* Icon */}
                  <div
                    className="w-14 h-14 rounded-2xl mx-auto mb-6 flex items-center justify-center"
                    style={{ background: 'rgba(99,102,241,0.15)' }}
                  >
                    <span
                      className="material-symbols-outlined text-primary text-2xl"
                      style={{ fontVariationSettings: "'FILL' 1, 'wght' 400" }}
                    >
                      menu_book
                    </span>
                  </div>

                  <h1 className="font-display text-4xl lg:text-5xl font-bold text-text-main leading-tight mb-4">
                    Start Your Study Session
                  </h1>
                  <p className="text-text-muted text-base mb-8 leading-relaxed">
                    The AI has synthesized your latest uploads. Ready to master{' '}
                    <em className="text-text-main not-italic font-medium">
                      {topWeak?.concept ?? 'your concepts'}
                    </em>?
                  </p>

                  {/* CTA buttons */}
                  <div className="flex gap-3 justify-center mb-8">
                    <button
                      className="btn-primary flex items-center gap-2 px-6 py-3 text-sm"
                      style={{ animation: 'fade-up 0.3s cubic-bezier(0.16,1,0.3,1) 0.08s both' }}
                      onClick={() => navigate('/study')}
                    >
                      <span className="material-symbols-outlined text-base">play_circle</span>
                      Begin Now
                    </button>
                    <button
                      className="btn-outline flex items-center gap-2 px-6 py-3 text-sm"
                      style={{ animation: 'fade-up 0.3s cubic-bezier(0.16,1,0.3,1) 0.16s both' }}
                      onClick={() => setShowPlanEditor(true)}
                    >
                      <span className="material-symbols-outlined text-base">edit_note</span>
                      Edit Plan
                    </button>
                  </div>

                  {/* Stats row */}
                  <div
                    className="flex items-center justify-center gap-5 text-xs text-text-muted/60 pt-6"
                    style={{ borderTop: '1px solid var(--surface-hi)' }}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm" style={{ color: 'rgba(99,102,241,0.5)' }}>schedule</span>
                      15–20 MINS
                    </div>
                    <div style={{ color: 'var(--surface-top)' }}>·</div>
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm" style={{ color: 'rgba(251,191,36,0.5)' }}>signal_cellular_alt</span>
                      LEVEL {avgDifficulty} DIFFICULTY
                    </div>
                    <div style={{ color: 'var(--surface-top)' }}>·</div>
                    <div className="flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-sm" style={{ color: 'rgba(52,211,153,0.5)' }}>lightbulb</span>
                      {loading ? '—' : <AnimatedCounter value={displayConcepts} />} CONCEPTS
                    </div>
                  </div>
                </div>

                {/* AI Recommendation */}
                {topWeak && (
                  <div
                    className="max-w-lg w-full mt-4 p-5 rounded-2xl"
                    style={{
                      animation: 'fade-up 0.3s cubic-bezier(0.16,1,0.3,1) 0.2s both',
                      background: 'rgba(251,146,60,0.06)',
                      border: '1px solid rgba(251,146,60,0.15)',
                      borderLeft: '3px solid var(--accent)',
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className="material-symbols-outlined text-accent mt-0.5 text-xl"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        tips_and_updates
                      </span>
                      <div>
                        <div className="text-sm font-semibold text-accent mb-1">AI Recommendation</div>
                        <p className="text-sm text-text-muted leading-relaxed">
                          You've been struggling with <em className="not-italic font-medium" style={{ color: 'var(--accent)' }}>"{topWeak.concept}"</em> when edge cases arise.
                          This session will focus {focusPercent}% more on these scenarios to maximize retention.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Empty state */}
                {!loading && !topWeak && stats?.overall?.total_attempts === 0 && (
                  <div
                    className="max-w-lg w-full mt-4 text-center"
                    style={{ animation: 'fade-up 0.3s cubic-bezier(0.16,1,0.3,1) 0.2s both' }}
                  >
                    <p className="text-text-muted text-sm mb-4">
                      Upload study notes to get a personalized recommendation.
                    </p>
                    <button
                      className="btn-outline flex items-center gap-2 mx-auto"
                      onClick={() => navigate('/upload')}
                    >
                      <span className="material-symbols-outlined text-base">upload_file</span>
                      Upload notes
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Progress tab */}
            {tab === 'progress' && (
              <div className="flex flex-col items-center flex-1 w-full">
                <div className="max-w-2xl w-full">
                  {/* Stats row — 4 metric chips */}
                  <div className="grid grid-cols-4 gap-3 mb-6">
                    {/* Avg Score */}
                    <div
                      className="p-4 rounded-xl text-center"
                      style={{ background: 'var(--surface-hi)' }}
                    >
                      <div className="text-xs text-text-muted/60 mb-1">AVG SCORE</div>
                      <div
                        className="text-2xl font-bold"
                        style={{ color: stats?.overall?.avg_score ?? 0 >= 70 ? '#34d399' : stats?.overall?.avg_score ?? 0 >= 50 ? 'var(--accent)' : '#f87171' }}
                      >
                        {stats?.overall?.avg_score ? Math.round(stats.overall.avg_score) : '—'}%
                      </div>
                    </div>

                    {/* Total Attempts */}
                    <div
                      className="p-4 rounded-xl text-center"
                      style={{ background: 'var(--surface-hi)' }}
                    >
                      <div className="text-xs text-text-muted/60 mb-1">ATTEMPTS</div>
                      <div className="text-2xl font-bold text-primary">
                        {stats?.overall?.total_attempts ?? 0}
                      </div>
                    </div>

                    {/* Concepts Tracked */}
                    <div
                      className="p-4 rounded-xl text-center"
                      style={{ background: 'var(--surface-hi)' }}
                    >
                      <div className="text-xs text-text-muted/60 mb-1">CONCEPTS</div>
                      <div className="text-2xl font-bold" style={{ color: '#6ee7b7' }}>
                        {stats?.by_concept?.length ?? 0}
                      </div>
                    </div>

                    {/* Best TAC */}
                    <div
                      className="p-4 rounded-xl text-center"
                      style={{ background: 'var(--surface-hi)' }}
                    >
                      <div className="text-xs text-text-muted/60 mb-1">BEST TAC</div>
                      <div className="text-sm font-bold text-primary">
                        {topTac} {topTac !== '—' && <span className="text-[10px]">{tacLabels[topTac]}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Concept Progress List */}
                  {stats?.by_concept && stats.by_concept.length > 0 && (
                    <div
                      className="panel mb-6 p-6"
                      style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) 0.12s both' }}
                    >
                      <h3 className="text-sm font-semibold text-text-main mb-4">Concept Breakdown</h3>
                      <div>
                        {stats.by_concept
                          .slice()
                          .sort((a, b) => a.avg_score - b.avg_score)
                          .map((c) => (
                            <ConceptProgressBar
                              key={c.concept}
                              concept={c.concept}
                              score={c.avg_score}
                              attemptCount={c.attempt_count}
                            />
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Focus Areas */}
                  {weakConcepts.length > 0 && weakConcepts.some(c => (c.avg_score ?? 100) < 60) && (
                    <div
                      className="panel mb-6 p-6"
                      style={{
                        animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) 0.16s both',
                        borderLeft: '3px solid #f87171',
                      }}
                    >
                      <h3 className="text-sm font-semibold text-text-main mb-4">Areas That Need Work</h3>
                      <div className="space-y-2">
                        {weakConcepts
                          .filter(c => (c.avg_score ?? 100) < 60)
                          .map((c) => (
                            <div
                              key={c.concept}
                              className="flex items-center justify-between p-3 rounded-lg"
                              style={{ background: 'var(--surface-hi)' }}
                            >
                              <div>
                                <div className="text-sm font-medium text-text-main">{c.concept}</div>
                                <div className="text-xs text-text-muted/60 mt-0.5">
                                  {Math.round(c.avg_score)}% accuracy
                                </div>
                              </div>
                              <button
                                className="btn-outline text-xs px-3 py-1.5 flex items-center gap-1.5"
                                onClick={() => navigate('/study', { state: { concept: c.concept } })}
                              >
                                <span className="material-symbols-outlined text-sm">play_arrow</span>
                                Practice
                              </button>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* Learning Path (V3 #7) */}
                  {learningPath?.path?.length > 0 && (
                    <div
                      className="panel p-6"
                      style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) 0.16s both' }}
                    >
                      <h3 className="text-sm font-semibold text-text-main mb-1">Learning Path</h3>
                      <p className="text-text-muted/60 text-xs font-body mb-4">
                        Recommended order — prerequisites first, your weak spots prioritized. 80%+ marks a concept complete.
                      </p>
                      <div className="space-y-1">
                        {learningPath.path.map((step, i) => (
                          <div
                            key={step.concept}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl ${step.status === 'current' ? 'bg-primary/5 border border-primary/20' : ''}`}
                          >
                            <span
                              className="material-symbols-outlined text-lg leading-none flex-shrink-0"
                              style={{
                                color: step.status === 'complete' ? '#34d399' : step.status === 'current' ? 'var(--primary)' : 'var(--text-muted)',
                                opacity: step.status === 'pending' ? 0.4 : 1,
                                fontVariationSettings: step.status === 'complete' ? "'FILL' 1" : "'FILL' 0",
                              }}
                            >
                              {step.status === 'complete' ? 'check_circle' : step.status === 'current' ? 'play_circle' : 'circle'}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className={`text-sm font-body truncate ${step.status === 'pending' ? 'text-text-muted/60' : 'text-text-main'}`}>
                                {i + 1}. {step.concept}
                                {step.avg_score !== null && <span className="text-text-muted/50 text-xs ml-2">{step.avg_score}%</span>}
                              </p>
                              {step.reason && step.status === 'current' && (
                                <p className="text-text-muted/50 text-xs font-body truncate">{step.reason}</p>
                              )}
                            </div>
                            {step.status !== 'complete' && (
                              <button
                                className="btn-outline text-xs px-3 py-1 flex-shrink-0"
                                onClick={() => navigate('/study', { state: { concept: step.concept } })}
                              >
                                Start
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Skill Heatmap (V2 #10) */}
                  {heatmap?.concepts?.length > 0 && (
                    <div
                      className="panel p-6"
                      style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) 0.2s both' }}
                    >
                      <h3 className="text-sm font-semibold text-text-main mb-1">Skill Heatmap</h3>
                      <p className="text-text-muted/60 text-xs font-body mb-4">Daily average score per concept</p>
                      <SkillHeatmap data={heatmap} />
                    </div>
                  )}

                  {/* TAC Breakdown */}
                  {stats?.by_tac && (
                    <div
                      className="panel p-6"
                      style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) 0.24s both' }}
                    >
                      <h3 className="text-sm font-semibold text-text-main mb-4">TAC Breakdown</h3>
                      <TACBreakdownBars data={stats.by_tac} />
                    </div>
                  )}

                  {/* TAC Skill Radar */}
                  {stats?.by_tac && (
                    <div
                      className="panel p-6"
                      style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) 0.32s both' }}
                    >
                      <p className="sidebar-label mb-3">Skill Radar</p>
                      <SkillRadar data={stats.by_tac} />
                    </div>
                  )}

                  {/* Confidence vs. performance (V2 #9) */}
                  {stats?.confidence_summary?.length > 0 && (
                    <div
                      className="panel p-6"
                      style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) 0.4s both' }}
                    >
                      <h3 className="text-sm font-semibold text-text-main mb-1">Confidence Check</h3>
                      <p className="text-text-muted/60 text-xs font-body mb-4">
                        How your confidence ratings compare to actual scores
                      </p>
                      <div className="space-y-3">
                        {stats.confidence_summary.map((c) => (
                          <div key={c.level}>
                            <div className="flex justify-between text-xs font-body mb-1">
                              <span className="text-text-main capitalize">{c.level} ({c.count})</span>
                              <span className="text-text-muted">{c.avg_score}% avg</span>
                            </div>
                            <div className="h-1.5 rounded-full" style={{ background: 'var(--card-border)' }}>
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${c.avg_score}%`,
                                  background: c.avg_score >= 70 ? '#34d399' : c.avg_score >= 45 ? '#fbbf24' : '#f87171',
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                      {(() => {
                        const high = stats.confidence_summary.find((c) => c.level === 'high');
                        if (!high || high.count < 3 || high.wrong / high.count <= 0.3) return null;
                        return (
                          <p className="text-xs font-body mt-3 text-amber-400/90">
                            ⚠ You were wrong on {high.wrong} of {high.count} answers you felt certain about — worth reviewing those concepts.
                          </p>
                        );
                      })()}
                    </div>
                  )}

                  {/* Most-skipped concepts (Issue #19) */}
                  {stats?.most_skipped?.length > 0 && (
                    <div
                      className="panel p-6"
                      style={{ animation: 'fade-up 0.35s cubic-bezier(0.16,1,0.3,1) 0.44s both' }}
                    >
                      <h3 className="text-sm font-semibold text-text-main mb-1">Most Skipped</h3>
                      <p className="text-text-muted/60 text-xs font-body mb-3">
                        Concepts you skip most often — usually a sign they need attention
                      </p>
                      <div className="space-y-2">
                        {stats.most_skipped.map((s) => (
                          <div key={s.concept} className="flex items-center justify-between">
                            <span className="text-sm text-text-main font-body truncate">{s.concept}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-text-muted font-body">{s.count}×</span>
                              <button
                                className="btn-outline text-xs px-2.5 py-1"
                                onClick={() => navigate('/study', { state: { concept: s.concept } })}
                              >
                                Practice
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* History tab */}
            {tab === 'history' && (
              <div className="flex flex-col items-center flex-1 w-full">
                <div className="max-w-2xl w-full">
                  <QuizHistoryList
                    sessions={history}
                    loading={history === null}
                  />
                </div>
              </div>
            )}
          </div>
        </PageTransition>
      }
    />
    {showPlanEditor && <LessonPlanEditor onClose={() => setShowPlanEditor(false)} />}

    {showOnboarding && (
      <Modal className="max-w-md">
        <h2 className="font-display text-2xl font-bold text-text-main mb-1">Welcome to Don's Den, {user?.name?.split(' ')[0]} 👋</h2>
        <p className="text-text-muted text-sm font-body mb-6">Three steps to get the most out of it:</p>
        <div className="space-y-4 mb-8">
          {ONBOARDING_STEPS.map((s, i) => (
            <div key={i} className="flex gap-3 items-start">
              <span className="material-symbols-outlined text-primary text-xl mt-0.5">{s.icon}</span>
              <div>
                <p className="text-text-main text-sm font-semibold">{s.title}</p>
                <p className="text-text-muted text-xs font-body leading-relaxed">{s.text}</p>
              </div>
            </div>
          ))}
        </div>
        <button
          className="btn-primary w-full py-2.5 text-sm"
          onClick={() => {
            setShowOnboarding(false);
            authService.updateProfile({ onboarded: true }).catch(() => {});
          }}
        >
          Get started
        </button>
      </Modal>
    )}
    </>
  );
}
