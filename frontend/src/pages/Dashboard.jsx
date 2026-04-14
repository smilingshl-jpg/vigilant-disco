import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import LeftSidebar from '../components/layout/LeftSidebar';
import RightSidebar from '../components/layout/RightSidebar';
import LessonPlanEditor from '../components/learning/LessonPlanEditor';
import PageTransition from '../components/layout/PageTransition';
import AnimatedCounter from '../components/ui/AnimatedCounter';
import { performanceService } from '../services/performanceService';
import { uploadService } from '../services/uploadService';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats]               = useState(null);
  const [loading, setLoading]           = useState(true);
  const [conceptCount, setConceptCount] = useState(0);
  const [showPlanEditor, setShowPlanEditor] = useState(false);

  useEffect(() => {
    performanceService.getStats()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));

    uploadService.list().then((r) => {
      const docs = r.documents || [];
      setConceptCount(docs.filter((d) => d.status === 'done').length * 6);
    }).catch(() => {});
  }, []);

  const weakConcepts = stats?.by_concept
    ?.sort((a, b) => a.avg_score - b.avg_score)
    .slice(0, 5) || [];

  const topWeak = weakConcepts[0];
  const avgDifficulty = Math.round(stats?.overall?.avg_score
    ? 5 - (stats.overall.avg_score / 100) * 4
    : 3);
  const focusPercent = topWeak ? Math.round(100 - topWeak.avg_score) : 20;
  const displayConcepts = loading ? 0 : (conceptCount || weakConcepts.length);

  return (
    <>
    <DashboardLayout
      left={<LeftSidebar mode="dashboard" />}
      right={<RightSidebar mode="resource" />}
      center={
        <PageTransition>
          <div className="flex flex-col items-center justify-center min-h-full px-8 py-12">

            {/* Session card */}
            <div
              className="panel relative max-w-lg w-full text-center p-10"
              style={{ animation: 'fade-up 0.25s cubic-bezier(0.16,1,0.3,1) both' }}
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
                  style={{ animation: 'fade-up 0.2s cubic-bezier(0.16,1,0.3,1) 0.05s both' }}
                  onClick={() => navigate('/study')}
                >
                  <span className="material-symbols-outlined text-base">play_circle</span>
                  Begin Now
                </button>
                <button
                  className="btn-outline flex items-center gap-2 px-6 py-3 text-sm"
                  style={{ animation: 'fade-up 0.2s cubic-bezier(0.16,1,0.3,1) 0.12s both' }}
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
                  animation: 'fade-up 0.22s cubic-bezier(0.16,1,0.3,1) 0.15s both',
                  background: 'rgba(251,146,60,0.06)',
                  borderLeft: '3px solid var(--accent)',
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
                style={{ animation: 'fade-up 0.2s cubic-bezier(0.16,1,0.3,1) 0.15s both' }}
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
        </PageTransition>
      }
    />
    {showPlanEditor && <LessonPlanEditor onClose={() => setShowPlanEditor(false)} />}
    </>
  );
}
