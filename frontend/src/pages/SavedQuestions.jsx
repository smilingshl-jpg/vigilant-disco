import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import PageTransition from '../components/layout/PageTransition';
import LatexText from '../components/ui/LatexText';
import { questionService } from '../services/questionService';

const TAC_LABELS = { K: 'Knowledge', A: 'Application', T: 'Thinking', C: 'Communication' };

// V2 #8 (bookmarks) + V2 #5/#6 (questions extracted from notes): browse, remove, practice
export default function SavedQuestions() {
  const [tab, setTab] = useState('bookmarked');
  const [bookmarked, setBookmarked] = useState(null); // null = loading
  const [extracted, setExtracted] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    questionService.getBookmarked()
      .then((r) => setBookmarked(r.questions || []))
      .catch(() => setBookmarked([]));
    questionService.getExtracted()
      .then((r) => setExtracted(r.questions || []))
      .catch(() => setExtracted([]));
  }, []);

  async function removeBookmark(id) {
    setBookmarked((qs) => qs.filter((q) => q.id !== id));
    try { await questionService.bookmark(id, false); } catch { /* already gone from view */ }
  }

  async function discardExtracted(id) {
    setExtracted((qs) => qs.filter((q) => q.id !== id));
    try { await questionService.discardExtracted(id); } catch { /* already gone from view */ }
  }

  function practice(pool) {
    navigate('/study', { state: { bookmarks: pool.map((q) => ({ ...q, bookmarked: tab === 'bookmarked' })) } });
  }

  const questions = tab === 'bookmarked' ? bookmarked : extracted;
  const emptyText = tab === 'bookmarked'
    ? 'Nothing saved yet — tap the bookmark icon on any question during a study session.'
    : 'No questions found in your notes yet — upload notes that contain exercises or practice problems.';

  return (
    <DashboardLayout
      center={
        <PageTransition>
          <div className="max-w-3xl mx-auto space-y-6 px-8 py-8">
            <div className="flex items-end justify-between" style={{ animation: 'fade-up 0.5s cubic-bezier(0.16,1,0.3,1) both' }}>
              <div>
                <h1 className="font-display text-4xl font-bold tracking-tight text-text-main mb-2">Saved Questions</h1>
                <p className="text-text-muted text-sm font-body">Bookmarks and questions found in your uploaded notes.</p>
              </div>
              {questions?.length > 0 && (
                <button className="btn-primary text-sm px-4 py-2 flex items-center gap-2" onClick={() => practice(questions)}>
                  <span className="material-symbols-outlined text-base leading-none">play_arrow</span>
                  Practice all ({questions.length})
                </button>
              )}
            </div>

            {/* Tabs */}
            <div className="flex gap-6 border-b" style={{ borderColor: 'var(--card-border)' }}>
              {[
                ['bookmarked', `Bookmarked (${bookmarked?.length ?? '…'})`],
                ['extracted', `From my notes (${extracted?.length ?? '…'})`],
              ].map(([t, label]) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`pb-2 text-sm font-medium transition-colors ${
                    tab === t ? 'text-primary border-b-2 border-primary' : 'text-text-muted/60 hover:text-text-main'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {questions === null && <p className="text-text-muted text-sm">Loading…</p>}

            {questions?.length === 0 && (
              <div className="p-8 rounded-xl border text-center" style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}>
                <span className="material-symbols-outlined text-3xl text-text-muted/40">
                  {tab === 'bookmarked' ? 'bookmark' : 'description'}
                </span>
                <p className="text-text-muted/60 text-sm mt-2 font-body">{emptyText}</p>
              </div>
            )}

            <div className="space-y-3">
              {(questions || []).map((q) => (
                <div key={q.id} className="p-4 rounded-xl border" style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}>
                  <div className="flex items-center gap-2 mb-2 text-xs font-body text-text-muted/60">
                    <span className="font-semibold text-primary">{TAC_LABELS[q.tac_type] || q.tac_type}</span>
                    <span>·</span>
                    <span>Level {q.difficulty}</span>
                    <span>·</span>
                    <span className="truncate">{q.concept_name}</span>
                    {tab === 'extracted' && (
                      <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] bg-primary/10 text-primary/80">from your notes</span>
                    )}
                  </div>
                  <p className="font-body text-text-main text-sm leading-relaxed">
                    <LatexText>{q.question_text}</LatexText>
                  </p>
                  <div className="flex gap-2 mt-3">
                    <button className="btn-outline text-xs px-3 py-1 flex items-center gap-1" onClick={() => practice([q])}>
                      <span className="material-symbols-outlined text-sm leading-none">play_arrow</span>
                      Practice
                    </button>
                    <button
                      className="btn-outline text-xs px-3 py-1 flex items-center gap-1 opacity-60 hover:opacity-100"
                      onClick={() => (tab === 'bookmarked' ? removeBookmark(q.id) : discardExtracted(q.id))}
                    >
                      <span className="material-symbols-outlined text-sm leading-none">
                        {tab === 'bookmarked' ? 'bookmark_remove' : 'delete'}
                      </span>
                      {tab === 'bookmarked' ? 'Remove' : 'Discard'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </PageTransition>
      }
    />
  );
}
