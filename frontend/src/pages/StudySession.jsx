import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import DashboardLayout from '../layouts/DashboardLayout';
import LeftSidebar from '../components/layout/LeftSidebar';
import RightSidebar from '../components/layout/RightSidebar';
import { questionService } from '../services/questionService';
import { aiService } from '../services/aiService';
import QuestionCard from '../components/learning/QuestionCard';
import AnswerInput from '../components/learning/AnswerInput';
import FeedbackPanel from '../components/learning/FeedbackPanel';
import StudyPlanScreen from '../components/learning/StudyPlanScreen';
import WorkedExample from '../components/learning/WorkedExample';
import ConfidenceSelector from '../components/learning/ConfidenceSelector';
import MathTools from '../components/tools/MathTools';
import GraphingCalculator from '../components/tools/GraphingCalculator';
import Modal from '../components/ui/Modal';

// ── Inline error card (only used twice in this file) ─────────────────────────
function ErrorCard({ title, message, actionLabel, onAction }) {
  return (
    <div className="rounded-2xl p-5" style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)' }}>
      <div className="flex items-start gap-3">
        <span className="material-symbols-outlined text-red-400 text-xl flex-shrink-0">error</span>
        <div className="flex-1">
          <div className="text-sm font-semibold text-red-400 mb-1">{title}</div>
          <div className="text-xs text-text-muted/70">{message}</div>
        </div>
      </div>
      <button className="mt-3 btn-outline text-xs py-1.5 px-4" onClick={onAction}>{actionLabel}</button>
    </div>
  );
}

// ── Weighted random pick ──────────────────────────────────────────────────────
function weightedPick(pool) {
  // pool: [{name, weight}]
  const total = pool.reduce((s, c) => s + c.weight, 0);
  let r = Math.random() * total;
  for (const c of pool) {
    r -= c.weight;
    if (r <= 0) return c.name;
  }
  return pool[pool.length - 1].name;
}

// ── Constants ────────────────────────────────────────────────────────────────
const SESSION_TARGET = 8;
const TAC_BAR_COLORS = { K: '#60a5fa', T: '#f472b6', A: '#34d399', C: '#fbbf24' };

// ── Session persistence (keyed by user ID to prevent cross-account bleed) ────
function sessionKey(userId) { return `study_sessions_${userId}`; }
function deckKey(userId)    { return `review_deck_${userId}`; }

function loadSessions(userId) {
  try { return JSON.parse(localStorage.getItem(sessionKey(userId)) || '[]'); } catch { return []; }
}

function saveSession(session, userId) {
  const sessions = loadSessions(userId).filter((s) => s.id !== session.id);
  localStorage.setItem(sessionKey(userId), JSON.stringify([session, ...sessions].slice(0, 20)));
  window.dispatchEvent(new CustomEvent('sessionSaved'));
}

export default function StudySession() {
  const [showPlan, setShowPlan]               = useState(true);
  const [selectedConcept, setSelectedConcept] = useState('');
  const [selectedTac, setSelectedTac]         = useState('K');
  const [difficulty, setDifficulty]           = useState(2);
  const [questionType, setQuestionType]       = useState('short_answer');
  const [selectedOption, setSelectedOption]   = useState(null);
  const [confidence, setConfidence]           = useState(null);
  const [hintsUsed, setHintsUsed]             = useState(0);
  const [question, setQuestion]               = useState(null);
  const [feedback, setFeedback]               = useState(null);
  const [loadingQ, setLoadingQ]               = useState(false);
  const [loadingGrade, setLoadingGrade]       = useState(false);
  const [sessionLog, setSessionLog]           = useState([]);
  const [history, setHistory]                 = useState([]);      // [{question, feedback, selectedOption}]
  const [viewIndex, setViewIndex]             = useState(null);    // null = live view, 0..N-1 = history
  const [explanation, setExplanation]         = useState('');
  const [showExplainModal, setShowExplainModal] = useState(false);
  const [genError, setGenError]               = useState(null);
  const [gradeError, setGradeError]           = useState(null);

  // Worked example
  const [showExample, setShowExample]         = useState(false);
  const [example, setExample]                 = useState(null);
  const [loadingExample, setLoadingExample]   = useState(false);

  // Mixed bag / multi-concept
  const [conceptPool, setConceptPool]         = useState([]); // [{name, weight}]
  const [isMixed, setIsMixed]                 = useState(false);

  // Master difficulty vs adaptive
  const manualDifficulty = useRef(2);
  const [isAdaptive, setIsAdaptive]           = useState(false);

  // Adaptive mode: engine picks difficulty + TAC (params omitted from generate calls)
  const [adaptiveMode, setAdaptiveMode]       = useState(false);

  // Session persistence
  const sessionId = useRef(`session_${Date.now()}`);
  const sessionStarted = useRef(false);

  const startTime = useRef(null);

  // Preload queue — array of Promises<question>
  const prefetchQueue = useRef([]);

  // Bookmarked-question session pool (V2 #8) — drained before any API generation
  const bookmarkPool = useRef([]);

  const { user } = useAuth();
  const userId = user?.id ?? 'guest';

  const navigate = useNavigate();
  const location = useLocation();
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const pendingNav = useRef(null);

  // Skip & session-end tracking
  const [skippedQuestions, setSkippedQuestions] = useState([]);
  const [showSessionEnd, setShowSessionEnd] = useState(false);

  // Math tools panel (V3 #4) + graphing calculator (V3 #3)
  const [showMathTools, setShowMathTools] = useState(false);
  const [showGrapher, setShowGrapher] = useState(false);

  function guardedNavigate(to) {
    if (sessionLog.length > 0 && !showPlan) {
      pendingNav.current = () => navigate(to);
      setShowLeaveModal(true);
    } else {
      navigate(to);
    }
  }

  // Handle navigation state — resume session or open review item
  useEffect(() => {
    const { resumeSession, reviewItem, bookmarks, concept: stateConcept } = location.state || {};
    if (stateConcept && !resumeSession && !reviewItem && !bookmarks) {
      // Direct concept launch (Dashboard Practice / Learning Path Start buttons)
      handlePlanStart([stateConcept], 'K', 2);
      navigate(location.pathname, { replace: true, state: {} });
      return;
    }
    if (resumeSession) {
      handleResumeSession(resumeSession);
      navigate(location.pathname, { replace: true, state: {} });
    } else if (bookmarks?.length) {
      // Session from bookmarked questions — pool drains first, then falls back to AI generation
      bookmarkPool.current = [...bookmarks];
      sessionId.current = `session_${Date.now()}`;
      sessionStarted.current = true;
      setSessionLog([]);
      setHistory([]);
      setShowPlan(false);
      generateQuestion(bookmarks[0].concept_name);
      navigate(location.pathname, { replace: true, state: {} });
    } else if (reviewItem) {
      // Show the saved question directly as a synthetic question object
      const synthetic = {
        id: `review_${Date.now()}`,
        question_text: reviewItem.question,
        concept_name: reviewItem.concept,
        tac_type: 'K',
        difficulty: 2,
        question_type: 'short_answer',
        options: null,
        hint: null,
      };
      setSelectedConcept(reviewItem.concept);
      setShowPlan(false);
      setQuestion(synthetic);
      // Show the saved answer as feedback
      setFeedback({
        verdict: 'saved',
        score: reviewItem.score ?? null,
        correct_answer: reviewItem.answer,
        explanation: '',
      });
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, []);

  // Browser tab close warning
  useEffect(() => {
    if (sessionLog.length === 0) return;
    const handler = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [sessionLog.length]);

  // Auto-save on every log update
  useEffect(() => {
    if (!sessionStarted.current || sessionLog.length === 0) return;
    const session = {
      id: sessionId.current,
      concept: selectedConcept,
      tac: selectedTac,
      difficulty: manualDifficulty.current,
      adaptive: adaptiveMode,
      startedAt: new Date().toISOString(),
      log: sessionLog,
      completed: false,
    };
    saveSession(session, userId);
  }, [sessionLog]);

  // ── Helpers ─────────────────────────────────────────────────────────────────
  function pickNextConcept() {
    if (!isMixed || conceptPool.length === 0) return selectedConcept;
    // Re-weight based on session performance so far
    const scoreByConcept = {};
    sessionLog.forEach((l) => {
      if (!scoreByConcept[l.concept]) scoreByConcept[l.concept] = [];
      scoreByConcept[l.concept].push(l.score);
    });
    const reweighted = conceptPool.map((c) => {
      const scores = scoreByConcept[c.name];
      const avg = scores ? scores.reduce((s, v) => s + v, 0) / scores.length : null;
      return { ...c, weight: Math.max(1, 100 - (avg ?? 50)) };
    });
    return weightedPick(reweighted);
  }

  // Fire-and-forget prefetch for the next question
  function prefetchNext(concept, tac, diff, qType) {
    const promise = questionService.generate(concept, diff, tac, qType)
      .then((r) => r.question)
      .catch(() => null); // silent fail — falls back to normal fetch
    prefetchQueue.current.push(promise);
    // Keep queue max 2 deep to avoid stale questions piling up
    if (prefetchQueue.current.length > 2) prefetchQueue.current.shift();
  }

  async function generateQuestion(concept, tac, diff) {
    const c = concept || pickNextConcept() || selectedConcept || 'General knowledge';
    // In adaptive mode omit params — backend getNextParams picks from the skill profile
    const t = adaptiveMode ? undefined : (tac || selectedTac);
    const d = adaptiveMode ? undefined : (diff ?? difficulty);
    setLoadingQ(true);
    setFeedback(null);
    setExplanation('');
    setQuestion(null);
    setSelectedOption(null);
    setConfidence(null);
    setHintsUsed(0);
    setViewIndex(null);
    setShowExample(false);
    setExample(null);
    startTime.current = Date.now();
    try {
      let q = null;
      // Bookmarked-question pool takes priority (V2 #8)
      if (bookmarkPool.current.length > 0) {
        q = bookmarkPool.current.shift();
        setSelectedConcept(q.concept_name);
      }
      // Try prefetch cache first — if already resolved, this is instant
      if (!q && prefetchQueue.current.length > 0) {
        q = await prefetchQueue.current.shift();
      }
      // Fallback to fresh fetch if prefetch failed or wasn't available
      if (!q) {
        const result = await questionService.generate(c, d, t, questionType);
        q = result.question;
      }
      setQuestion(q);
      setGenError(null);
      if (adaptiveMode && q) {
        // Reflect the engine's choice in the sidebar controls
        if (q.difficulty) applyAdaptiveDifficulty(q.difficulty);
        if (q.tac_type) setSelectedTac(q.tac_type);
      }
      // Prefetch only in manual mode — adaptive params go stale after every answer
      if (!adaptiveMode) {
        const nextConcept = pickNextConcept() || c;
        prefetchNext(nextConcept, t, d, questionType);
      }
    } catch (err) {
      console.error(err);
      setGenError(err.response?.data?.error || err.message || 'Failed to generate question');
    } finally {
      setLoadingQ(false);
    }
  }

  // onStart receives concepts[] (array), tac, diff
  function handlePlanStart(concepts, tac, diff) {
    const conceptList = Array.isArray(concepts) ? concepts : [concepts];
    const firstConcept = conceptList[0];
    const clampedDiff = Math.max(1, Math.min(5, diff));

    setSelectedConcept(firstConcept);
    setSelectedTac(tac);
    setDifficulty(clampedDiff);
    manualDifficulty.current = clampedDiff;
    setIsAdaptive(false);
    setShowPlan(false);

    // Set up pool for mixed/multi
    if (conceptList.length > 1) {
      setIsMixed(true);
      setConceptPool(conceptList.map((name, i) => ({ name, weight: 100 - i * 5 })));
    } else {
      setIsMixed(false);
      setConceptPool([]);
    }

    // New session id
    sessionId.current = `session_${Date.now()}`;
    sessionStarted.current = true;
    setSessionLog([]);
    setHistory([]);
    setViewIndex(null);

    generateQuestion(firstConcept, tac, clampedDiff);
  }

  function handleResumeSession(session) {
    setSelectedConcept(session.concept);
    setSelectedTac(session.tac);
    // First resumed question uses saved params; adaptive kicks in from the next one
    setAdaptiveMode(!!session.adaptive);
    const d = Math.max(1, Math.min(5, session.difficulty));
    setDifficulty(d);
    manualDifficulty.current = d;
    setSessionLog(session.log || []);
    setHistory([]); // History not currently persisted in basic save
    setViewIndex(null);
    sessionId.current = session.id;
    sessionStarted.current = true;
    setShowPlan(false);
    generateQuestion(session.concept, session.tac, d);
  }

  // Difficulty: master slider controls manualDifficulty; adaptive updates difficulty only
  function handleDifficultyChange(val) {
    const v = Math.max(1, Math.min(5, val));
    setDifficulty(v);
    manualDifficulty.current = v;
    setIsAdaptive(false);
    setAdaptiveMode(false); // manual override exits adaptive mode
    prefetchQueue.current = []; // stale prefetches when difficulty changes
  }

  function handleResetDifficulty() {
    setDifficulty(manualDifficulty.current);
    setIsAdaptive(false);
    setAdaptiveMode(false);
  }

  function handleAdaptiveModeChange(on) {
    setAdaptiveMode(on);
    prefetchQueue.current = []; // params source changed either way
  }

  function applyAdaptiveDifficulty(newDiff) {
    const clamped = Math.max(1, Math.min(5, newDiff));
    setDifficulty(clamped);
    setIsAdaptive(clamped !== manualDifficulty.current);
  }

  async function gradeAnswer(answer) {
    setLoadingGrade(true);
    setGradeError(null);
    const timeTaken = Math.round((Date.now() - startTime.current) / 1000);
    try {
      const result = await questionService.submit(question.id, answer, timeTaken, question.concept_name, confidence, hintsUsed);
      setFeedback(result);
      if (result.new_difficulty) applyAdaptiveDifficulty(result.new_difficulty);
      if (adaptiveMode && result.new_tac_type) setSelectedTac(result.new_tac_type);
      setSessionLog((prev) => [
        ...prev,
        { question: question.question_text, score: result.score, concept: question.concept_name, tac: question.tac_type },
      ]);
      setHistory((prev) => [...prev, { question, feedback: result, selectedOption: answer }]);
    } catch (err) {
      console.error(err);
      setGradeError(err.response?.data?.error || err.message || 'Failed to grade answer');
    }
    finally { setLoadingGrade(false); }
  }

  async function handleToggleBookmark() {
    if (!question || String(question.id).startsWith('review_')) return;
    const next = !question.bookmarked;
    setQuestion((q) => (q ? { ...q, bookmarked: next } : q)); // optimistic
    try {
      await questionService.bookmark(question.id, next);
    } catch {
      setQuestion((q) => (q ? { ...q, bookmarked: !next } : q));
    }
  }

  function handleSelectOption(letter) {
    if (selectedOption || !question) return;
    setSelectedOption(letter);
    gradeAnswer(letter);
  }

  function handleSubmit(answer) {
    if (!question || !answer.trim()) return;
    gradeAnswer(answer);
  }

  async function handleExplainMistake() {
    if (!question) return;
    try {
      const { explanation: exp } = await aiService.explainStructured(question.concept_name);
      setExplanation(exp);
      setShowExplainModal(true);
    } catch (err) { console.error(err); }
  }

  async function handleShowExample() {
    if (!question) return;
    setLoadingExample(true);
    try {
      const { example: ex } = await aiService.workedExample(question.concept_name, difficulty, selectedTac);
      setExample(ex);
      setShowExample(true);
    } catch (err) {
      console.error(err);
      setExample(null);
    }
    finally { setLoadingExample(false); }
  }

  function handlePrevious() {
    if (viewIndex === null && history.length > 0) setViewIndex(history.length - 1);
    else if (viewIndex > 0) setViewIndex(v => v - 1);
  }

  function handleNext() {
    if (viewIndex === null) return; // already at live
    if (viewIndex === history.length - 1) setViewIndex(null); // back to live
    else setViewIndex(v => v + 1);
  }

  const isViewingHistory = viewIndex !== null;
  const progressDenom = Math.max(SESSION_TARGET, sessionLog.length + (question ? 1 : 0));
  const tacCounts = sessionLog.reduce((m, l) => { if (l.tac) m[l.tac] = (m[l.tac] || 0) + 1; return m; }, {});
  const displayQuestion = isViewingHistory ? history[viewIndex].question : question;
  const displayFeedback = isViewingHistory ? history[viewIndex].feedback : feedback;
  const displayOption   = isViewingHistory ? history[viewIndex].selectedOption : selectedOption;

  function handleSaveToReview() {
    if (!question) return;
    const key = deckKey(userId);
    const deck = JSON.parse(localStorage.getItem(key) || '[]');
    deck.unshift({
      concept: question.concept_name,
      question: question.question_text,
      answer: feedback?.correct_answer ?? '',
      score: feedback?.score ?? null,
      savedAt: new Date().toISOString(),
    });
    localStorage.setItem(key, JSON.stringify(deck));
    window.dispatchEvent(new CustomEvent('reviewDeckUpdated'));
  }

  // ── Skip & session-end handlers ──────────────────────────────────────────────
  function handleSkip() {
    if (!question) return;
    setSkippedQuestions((prev) => [...prev, question]);
    // Persist the skip for analytics (Issue #19) — fire-and-forget, synthetic ids excluded
    if (!String(question.id).startsWith('review_')) {
      questionService.skip(question.id).catch(() => {});
    }
    generateQuestion();
  }

  function handleEndSession() {
    if (sessionLog.length === 0) {
      setShowPlan(true);
      return;
    }
    setShowSessionEnd(true);
  }

  function handleFinishSession() {
    saveSession({ id: sessionId.current, concept: selectedConcept, tac: selectedTac, difficulty: manualDifficulty.current, adaptive: adaptiveMode, startedAt: new Date().toISOString(), log: sessionLog, completed: true }, userId);
    navigate('/');
  }

  function handlePracticeSkipped() {
    if (skippedQuestions.length === 0) return;
    setQuestion(skippedQuestions[0]);
    setFeedback(null);
    setShowSessionEnd(false);
  }

  // ── Leave modal actions ─────────────────────────────────────────────────────
  // completed=true marks the session done (won't appear in "resume" list)
  function handleLeave(completed) {
    saveSession({ id: sessionId.current, concept: selectedConcept, tac: selectedTac, difficulty: manualDifficulty.current, adaptive: adaptiveMode, startedAt: new Date().toISOString(), log: sessionLog, completed }, userId);
    setShowLeaveModal(false);
    if (pendingNav.current) { pendingNav.current(); pendingNav.current = null; }
  }

  return (
    <>
      <DashboardLayout
        showSearch
        onNavigate={guardedNavigate}
        left={
          <LeftSidebar
            mode="session"
            tacType={selectedTac}
            onTacChange={(v) => { setSelectedTac(v); setAdaptiveMode(false); prefetchQueue.current = []; }}
            questionType={questionType}
            onQuestionTypeChange={(v) => { setQuestionType(v); prefetchQueue.current = []; }}
            difficulty={difficulty}
            onDifficultyChange={handleDifficultyChange}
            isAdaptive={isAdaptive}
            adaptiveMode={adaptiveMode}
            onAdaptiveModeChange={handleAdaptiveModeChange}
            onResetDifficulty={handleResetDifficulty}
            onNavigate={guardedNavigate}
            onGenerateQuiz={() => { setShowPlan(true); setQuestion(null); setFeedback(null); setSessionLog([]); sessionStarted.current = false; setIsMixed(false); setIsAdaptive(false); setAdaptiveMode(false); }}
          />
        }
        right={
          <RightSidebar
            mode="session"
            answered={sessionLog.length}
            total={sessionLog.length + (question ? 1 : 0)}
            currentConcept={displayQuestion?.concept_name || selectedConcept}
            onSimilarQuestion={() => generateQuestion()}
            onExplainMistake={handleExplainMistake}
            onSaveToReview={handleSaveToReview}
            onPrevious={handlePrevious}
            onNext={handleNext}
            canGoPrev={viewIndex === null ? history.length > 0 : viewIndex > 0}
            canGoNext={viewIndex !== null}
            historyPosition={viewIndex !== null ? `${viewIndex + 1} / ${history.length}` : null}
          />
        }
        center={
          <div className="max-w-2xl mx-auto px-6 py-6 space-y-4">

            {/* Progress bar */}
            {!showPlan && (
              <div className="flex items-center gap-3 mb-2">
                <span className="font-mono text-xs text-text-muted">
                  Q {sessionLog.length + 1} / {progressDenom}
                </span>
                <div className="flex-1 h-[3px] rounded-full bg-surface-hi overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-350"
                    style={{ width: `${Math.min(100, (sessionLog.length / progressDenom) * 100)}%` }}
                  />
                </div>
                {sessionLog.length > 0 && (
                  <div
                    className="flex h-[3px] w-16 rounded-full overflow-hidden bg-surface-hi"
                    title={'TAC balance — ' + ['K', 'T', 'A', 'C'].filter((k) => tacCounts[k]).map((k) => `${k}: ${tacCounts[k]}`).join(' · ')}
                  >
                    {['K', 'T', 'A', 'C'].map((k) => tacCounts[k] ? (
                      <div
                        key={k}
                        className="h-full transition-all duration-350"
                        style={{ width: `${(tacCounts[k] / sessionLog.length) * 100}%`, background: TAC_BAR_COLORS[k] }}
                      />
                    ) : null)}
                  </div>
                )}
                <button
                  className="flex items-center gap-1 text-xs text-text-muted hover:text-text-main transition-colors"
                  onClick={() => setShowMathTools(true)}
                  title="Math tools — quadratic solver & simplifier"
                >
                  <span className="material-symbols-outlined text-sm">calculate</span>
                  Tools
                </button>
                <button
                  className="flex items-center gap-1 text-xs text-text-muted hover:text-text-main transition-colors"
                  onClick={() => setShowGrapher(true)}
                  title="Desmos graphing calculator"
                >
                  <span className="material-symbols-outlined text-sm">show_chart</span>
                  Graph
                </button>
                <button
                  className="flex items-center gap-1 text-xs text-text-muted hover:text-text-main transition-colors"
                  onClick={handleEndSession}
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                  End
                </button>
              </div>
            )}

            {showPlan && !loadingQ && (
              <StudyPlanScreen onStart={handlePlanStart} onResume={handleResumeSession} />
            )}

            {loadingQ && (
              <div className="rounded-2xl p-6 space-y-4" style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)' }}>
                <div className="skeleton h-3 w-24 rounded-full" />
                <div className="skeleton h-4 w-full rounded-full" />
                <div className="skeleton h-4 w-4/5 rounded-full" />
                <div className="skeleton h-24 w-full rounded-xl mt-4" />
              </div>
            )}

            {genError && !loadingQ && !question && !showPlan && (
              <ErrorCard title="Failed to generate question" message={genError} actionLabel="Try again" onAction={() => generateQuestion()} />
            )}

            {displayQuestion && !loadingQ && (
              <>
                <AnimatePresence>
                  {isViewingHistory && (
                    <motion.div
                      key="history-banner"
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2, ease: [0.16,1,0.3,1] }}
                      className="flex items-center gap-3 px-5 py-3 rounded-xl mb-4 border border-primary/20 bg-primary/5"
                    >
                      <span className="material-symbols-outlined text-primary text-xl">history</span>
                      <div className="flex-1">
                        <div className="text-xs font-semibold text-primary">Viewing Past Question</div>
                        <div className="text-[10px] text-primary/60">This question has already been answered.</div>
                      </div>
                      <button
                        className="btn-primary py-1 px-3 text-[10px] h-auto rounded-full"
                        onClick={() => setViewIndex(null)}
                      >
                        Back to Live
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={displayQuestion.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.35, ease: [0.16,1,0.3,1] }}
                  >
                    <QuestionCard
                      question={displayQuestion}
                      questionNumber={isViewingHistory ? viewIndex + 1 : sessionLog.length + 1}
                      onSelectOption={handleSelectOption}
                      selectedOption={displayOption}
                      disabled={isViewingHistory}
                      onToggleBookmark={isViewingHistory ? undefined : handleToggleBookmark}
                      hintsUsed={isViewingHistory ? 3 : hintsUsed}
                      onRevealHint={isViewingHistory ? undefined : () => setHintsUsed((n) => Math.min(3, n + 1))}
                    />
                  </motion.div>
                </AnimatePresence>

                {/* MCQ skip button */}
                {!displayFeedback && !isViewingHistory && displayQuestion?.question_type === 'mcq' && (
                  <div className="flex justify-end mt-2">
                    <button
                      className="btn-outline text-xs py-1.5 px-3 flex items-center gap-1.5"
                      onClick={handleSkip}
                    >
                      Skip
                      <span className="material-symbols-outlined text-sm leading-none">skip_next</span>
                    </button>
                  </div>
                )}

                {!displayFeedback && !isViewingHistory && (
                  <>
                    <ConfidenceSelector value={confidence} onChange={setConfidence} disabled={loadingGrade} />
                    {!showExample && (
                      <button
                        onClick={handleShowExample}
                        disabled={loadingExample}
                        className="btn-outline w-full mb-3 text-xs py-2 flex items-center justify-center gap-2 opacity-60 hover:opacity-100 transition-opacity"
                      >
                        <span className="material-symbols-outlined text-sm">lightbulb</span>
                        Show me an example first
                      </button>
                    )}

                    {showExample && (
                      <WorkedExample
                        example={example}
                        loading={loadingExample}
                        onDismiss={() => setShowExample(false)}
                      />
                    )}

                    {gradeError && (
                      <ErrorCard title="Failed to grade answer" message={gradeError} actionLabel="Dismiss" onAction={() => setGradeError(null)} />
                    )}
                    <AnswerInput onSubmit={handleSubmit} loading={loadingGrade} questionType={displayQuestion.question_type} onSkip={handleSkip} />
                  </>
                )}

                <AnimatePresence>
                  {displayFeedback && (
                    <motion.div
                      key="feedback"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.28, ease: [0.16,1,0.3,1] }}
                    >
                      <FeedbackPanel
                        feedback={displayFeedback}
                        concept={displayQuestion.concept_name}
                        onNext={isViewingHistory ? () => setViewIndex(null) : () => generateQuestion()}
                        onExplain={handleExplainMistake}
                        explanation={explanation}
                        showExplainModal={showExplainModal}
                        onCloseModal={() => setShowExplainModal(false)}
                        nextLabel={isViewingHistory ? 'Return to Current' : 'Next Question'}
                        isSessionEnd={!isViewingHistory && feedback && sessionLog.length >= SESSION_TARGET}
                        onFinish={handleEndSession}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </>
            )}
          </div>
        }
      />

      {/* ── Math tools (V3 #4) ──────────────────────────────────── */}
      {showMathTools && <MathTools onClose={() => setShowMathTools(false)} />}

      {/* ── Graphing calculator (V3 #3) ─────────────────────────── */}
      {showGrapher && <GraphingCalculator onClose={() => setShowGrapher(false)} initialExpression={question?.graph_expression} />}

      {/* ── Leave modal ─────────────────────────────────────────── */}
      {showLeaveModal && (
        <Modal>
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-2xl text-amber-400">warning</span>
            <h2 className="text-base font-bold text-text-main">Active Session</h2>
          </div>
          <p className="text-sm text-text-muted mb-6">
            You have <strong className="text-text-main">{sessionLog.length} question{sessionLog.length !== 1 ? 's' : ''}</strong> answered in this session. Save it so you can resume later?
          </p>
          <div className="flex flex-col gap-2">
            <button className="btn-primary py-2.5 text-sm flex items-center justify-center gap-2" onClick={() => handleLeave(false)}>
              <span className="material-symbols-outlined text-base">save</span>
              Save & Leave
            </button>
            <button className="btn-outline py-2.5 text-sm" onClick={() => handleLeave(true)}>Discard & Leave</button>
            <button className="text-xs text-text-muted/50 hover:text-text-muted py-1 transition-colors" onClick={() => { setShowLeaveModal(false); pendingNav.current = null; }}>
              Cancel — stay in session
            </button>
          </div>
        </Modal>
      )}

      {/* ── Session-end modal ───────────────────────────────────── */}
      {showSessionEnd && (
        <Modal>
            <div className="flex items-center gap-3 mb-6">
              <span className="material-symbols-outlined text-2xl text-primary">check_circle</span>
              <h2 className="text-lg font-bold text-text-main">Session Summary</h2>
            </div>

            {/* Stats row */}
            <div className="space-y-3 mb-6">
              <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-surface-hi">
                <span className="text-sm text-text-muted">Questions Answered</span>
                <span className="text-lg font-semibold text-text-main">{sessionLog.length}</span>
              </div>
              {sessionLog.length > 0 && (
                <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-surface-hi">
                  <span className="text-sm text-text-muted">Average Score</span>
                  <span className="text-lg font-semibold text-text-main">
                    {Math.round(sessionLog.reduce((sum, q) => sum + (q.score || 0), 0) / sessionLog.length)}%
                  </span>
                </div>
              )}
              {skippedQuestions.length > 0 && (
                <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-surface-hi">
                  <span className="text-sm text-text-muted">Questions Skipped</span>
                  <span className="text-lg font-semibold text-accent">{skippedQuestions.length}</span>
                </div>
              )}
            </div>

            {/* Skipped questions list */}
            {skippedQuestions.length > 0 && (
              <div className="mb-6">
                <div className="text-xs font-semibold uppercase tracking-widest text-text-muted mb-3 opacity-70">Skipped Questions</div>
                <div className="max-h-48 overflow-y-auto space-y-2">
                  {skippedQuestions.map((q, i) => (
                    <div key={i} className="p-3 rounded-lg bg-surface-hi border border-card-border text-xs text-text-muted leading-relaxed">
                      {q.question_text?.substring(0, 100)}...
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col gap-2">
              {skippedQuestions.length > 0 && (
                <button
                  className="btn-outline py-2.5 text-sm flex items-center justify-center gap-2"
                  onClick={handlePracticeSkipped}
                >
                  <span className="material-symbols-outlined text-base">play_circle</span>
                  Practice Skipped
                </button>
              )}
              <button
                className="btn-primary py-2.5 text-sm flex items-center justify-center gap-2"
                onClick={handleFinishSession}
              >
                <span className="material-symbols-outlined text-base">flag</span>
                Finish Session
              </button>
              <button
                className="text-xs text-text-muted/50 hover:text-text-muted py-1 transition-colors"
                onClick={() => setShowSessionEnd(false)}
              >
                Continue Session
              </button>
            </div>
        </Modal>
      )}
    </>
  );
}
