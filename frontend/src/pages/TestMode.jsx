import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import PageTransition from '../components/layout/PageTransition';
import QuestionCard from '../components/learning/QuestionCard';
import AnswerInput from '../components/learning/AnswerInput';
import LatexText from '../components/ui/LatexText';
import { testService } from '../services/testService';
import { questionService } from '../services/questionService';
import { performanceService } from '../services/performanceService';

const TYPE_LABELS = { mcq: 'Multiple choice', short_answer: 'Short answer', written: 'Written', multi_step: 'Multi-step' };
const TAC_LABELS = { K: 'Knowledge', A: 'Application', T: 'Thinking', C: 'Communication' };

// V2 #2 — Custom Test Builder: config -> timed session (feedback deferred) -> report
export default function TestMode() {
  const [phase, setPhase] = useState('builder'); // builder | generating | session | results

  // Builder state
  const [concepts, setConcepts] = useState([]);           // available
  const [selected, setSelected] = useState([]);           // chosen concept names
  const [counts, setCounts] = useState({ mcq: 3, short_answer: 2, written: 0, multi_step: 0 });
  const [tac, setTac] = useState('mixed');
  const [difficulty, setDifficulty] = useState(3);
  const [timeLimit, setTimeLimit] = useState('');          // minutes, '' = none
  const [error, setError] = useState(null);

  // Session state
  const [questions, setQuestions] = useState([]);
  const [config, setConfig] = useState(null);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState([]);              // parallel to questions: { answer, result }
  const [grading, setGrading] = useState(false);
  const [selectedOption, setSelectedOption] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const startedAt = useRef(null);
  const timerRef = useRef(null);
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    performanceService.getConcepts()
      .then((r) => setConcepts(r.concepts || []))
      .catch(() => setConcepts([]));
    return () => clearInterval(timerRef.current);
  }, []);

  const totalRequested = Object.values(counts).reduce((s, n) => s + (parseInt(n) || 0), 0);

  async function startTest() {
    setError(null);
    setPhase('generating');
    try {
      const r = await testService.generate({
        concepts: selected,
        counts: Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, parseInt(v) || 0])),
        tac,
        difficulty,
        time_limit: timeLimit ? parseInt(timeLimit) : null,
      });
      setQuestions(r.questions);
      setConfig(r.config);
      setResults([]);
      setIndex(0);
      setSelectedOption(null);
      startedAt.current = Date.now();
      if (r.config.time_limit) {
        setSecondsLeft(r.config.time_limit * 60);
        timerRef.current = setInterval(() => {
          setSecondsLeft((s) => {
            if (s <= 1) { clearInterval(timerRef.current); return 0; }
            return s - 1;
          });
        }, 1000);
      }
      setPhase('session');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate test');
      setPhase('builder');
    }
  }

  // Time expiry ends the test with unanswered questions counted wrong
  useEffect(() => {
    if (secondsLeft === 0 && phase === 'session') finishTest(results);
  }, [secondsLeft]);

  async function answerCurrent(answer) {
    if (grading) return;
    setGrading(true);
    const q = questions[index];
    let result = null;
    try {
      result = await questionService.submit(q.id, answer, 0, q.concept_name);
    } catch {
      result = { score: 0, correct: false, verdict: 'Grading failed', correct_answer: q.answer };
    }
    const next = [...results, { question: q, answer, result }];
    setResults(next);
    setGrading(false);
    setSelectedOption(null);
    if (index + 1 >= questions.length) finishTest(next);
    else setIndex(index + 1);
  }

  function finishTest(finalResults) {
    clearInterval(timerRef.current);
    const timeTaken = Math.round((Date.now() - startedAt.current) / 1000);
    const graded = finalResults.filter((r) => r.result);
    const total = questions.length;
    const correct = graded.filter((r) => r.result.correct).length;
    const score = total ? Math.round(graded.reduce((s, r) => s + (r.result.score || 0), 0) / total) : 0;

    const agg = (keyFn) => {
      const m = {};
      for (const r of graded) {
        const k = keyFn(r.question);
        if (!k) continue;
        m[k] = m[k] || { total: 0, correct: 0, sum: 0 };
        m[k].total += 1;
        if (r.result.correct) m[k].correct += 1;
        m[k].sum += r.result.score || 0;
      }
      return Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { total: v.total, correct: v.correct, avg: Math.round(v.sum / v.total) }]));
    };

    const summary = {
      config,
      total,
      correct,
      score,
      by_type: agg((q) => q.question_type),
      by_tac: agg((q) => q.tac_type),
      time_taken: timeTaken,
    };
    testService.saveResult(summary).then(setSaved).catch(() => setSaved({ saved: false }));
    setPhase('results');
  }

  function retryMissed() {
    const missed = results.filter((r) => r.result && !r.result.correct).map((r) => r.question);
    if (!missed.length) return;
    setQuestions(missed);
    setResults([]);
    setIndex(0);
    setSelectedOption(null);
    setSecondsLeft(null);
    startedAt.current = Date.now();
    setPhase('session');
  }

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  return (
    <DashboardLayout
      center={
        <PageTransition>
          <div className="max-w-3xl mx-auto space-y-6 px-8 py-8">

            {phase === 'builder' && (
              <>
                <div style={{ animation: 'fade-up 0.5s cubic-bezier(0.16,1,0.3,1) both' }}>
                  <h1 className="font-display text-4xl font-bold tracking-tight text-text-main mb-2">Test Builder</h1>
                  <p className="text-text-muted text-sm font-body">Build a custom test — pick exactly what you want to be tested on.</p>
                </div>

                {error && (
                  <div className="px-4 py-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-300 text-sm font-body">{error}</div>
                )}

                {/* Concepts */}
                <div className="panel p-6">
                  <p className="sidebar-label mb-3">Concepts</p>
                  {concepts.length === 0 ? (
                    <p className="text-text-muted/60 text-sm font-body">Upload notes first to get concepts.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {concepts.map((c) => {
                        const on = selected.includes(c.name);
                        return (
                          <button
                            key={c.id || c.name}
                            onClick={() => setSelected((s) => on ? s.filter((n) => n !== c.name) : [...s, c.name])}
                            className={`px-3 py-1.5 rounded-full text-xs font-body border transition-all ${
                              on ? 'bg-primary/15 border-primary/40 text-primary font-semibold' : 'border-transparent text-text-muted hover:text-text-main'
                            }`}
                            style={!on ? { background: 'var(--card-bg)' } : undefined}
                          >
                            {c.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Question counts */}
                <div className="panel p-6">
                  <p className="sidebar-label mb-3">Questions per type <span className="text-text-muted/40 normal-case">(max 12 total)</span></p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {Object.keys(counts).map((t) => (
                      <div key={t}>
                        <label className="text-text-muted text-xs font-body block mb-1.5">{TYPE_LABELS[t]}</label>
                        <input
                          type="number" min={0} max={12}
                          className="w-full bg-transparent text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2"
                          style={{ borderColor: 'var(--card-border)' }}
                          value={counts[t]}
                          onChange={(e) => setCounts({ ...counts, [t]: e.target.value })}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* TAC / difficulty / timer */}
                <div className="panel p-6 grid md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-text-muted text-xs font-body block mb-1.5">TAC focus</label>
                    <select
                      className="w-full text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2"
                      style={{ borderColor: 'var(--card-border)', background: 'var(--card-bg)' }}
                      value={tac}
                      onChange={(e) => setTac(e.target.value)}
                    >
                      <option value="mixed">Mixed</option>
                      {Object.entries(TAC_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-text-muted text-xs font-body block mb-1.5">Difficulty: {difficulty}/5</label>
                    <input
                      type="range" min={1} max={5} className="w-full"
                      value={difficulty}
                      onChange={(e) => setDifficulty(parseInt(e.target.value))}
                    />
                  </div>
                  <div>
                    <label className="text-text-muted text-xs font-body block mb-1.5">Time limit (minutes, optional)</label>
                    <input
                      type="number" min={1} max={180} placeholder="None"
                      className="w-full bg-transparent text-text-main text-sm font-body outline-none border rounded-lg px-3 py-2"
                      style={{ borderColor: 'var(--card-border)' }}
                      value={timeLimit}
                      onChange={(e) => setTimeLimit(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  className="btn-primary w-full py-3 text-sm flex items-center justify-center gap-2"
                  disabled={selected.length === 0 || totalRequested === 0 || totalRequested > 12}
                  onClick={startTest}
                >
                  <span className="material-symbols-outlined text-base leading-none">rocket_launch</span>
                  Generate test ({totalRequested} question{totalRequested !== 1 ? 's' : ''})
                </button>
              </>
            )}

            {phase === 'generating' && (
              <div className="text-center py-24">
                <span className="material-symbols-outlined text-primary animate-spin" style={{ fontSize: 40 }}>progress_activity</span>
                <p className="text-text-muted text-sm font-body mt-4">Building your test — one question at a time…</p>
                <p className="text-text-muted/50 text-xs font-body mt-1">This can take up to a minute for larger tests.</p>
              </div>
            )}

            {phase === 'session' && questions[index] && (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-text-muted text-sm font-body">Question {index + 1} of {questions.length}</p>
                  {secondsLeft !== null && (
                    <span className={`text-sm font-semibold font-body ${secondsLeft < 300 ? 'text-red-400' : 'text-text-main'}`}>
                      ⏱ {fmt(secondsLeft)}
                    </span>
                  )}
                </div>
                <div className="h-1 rounded-full" style={{ background: 'var(--card-border)' }}>
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(index / questions.length) * 100}%` }} />
                </div>

                <QuestionCard
                  question={questions[index]}
                  onSelectOption={(letter) => { if (!selectedOption) { setSelectedOption(letter); answerCurrent(letter); } }}
                  selectedOption={selectedOption}
                />
                {/* No hints, no feedback until the end — test conditions */}
                {questions[index].question_type !== 'mcq' && (
                  <AnswerInput onSubmit={answerCurrent} loading={grading} questionType={questions[index].question_type} />
                )}
                {grading && <p className="text-text-muted/60 text-xs font-body text-center">Recording answer…</p>}
              </>
            )}

            {phase === 'results' && (
              <>
                <div style={{ animation: 'fade-up 0.5s cubic-bezier(0.16,1,0.3,1) both' }}>
                  <h1 className="font-display text-4xl font-bold tracking-tight text-text-main mb-2">Test Results</h1>
                  <p className="text-text-muted text-sm font-body">
                    {results.filter((r) => r.result?.correct).length} of {questions.length} correct
                    {saved?.saved === false && ' · (result not saved — run the 007 migration)'}
                  </p>
                </div>

                {/* Overall score */}
                <div className="panel p-8 text-center">
                  <p className="font-display text-6xl font-bold text-text-main">
                    {questions.length ? Math.round(results.reduce((s, r) => s + (r.result?.score || 0), 0) / questions.length) : 0}%
                  </p>
                  <p className="text-text-muted text-sm font-body mt-2">Overall score</p>
                </div>

                {/* Per type / per TAC */}
                <div className="grid md:grid-cols-2 gap-4">
                  {[['By question type', (q) => q.question_type, TYPE_LABELS], ['By TAC category', (q) => q.tac_type, TAC_LABELS]].map(([title, keyFn, labels]) => {
                    const m = {};
                    for (const r of results) {
                      const k = keyFn(r.question);
                      m[k] = m[k] || { total: 0, sum: 0 };
                      m[k].total += 1;
                      m[k].sum += r.result?.score || 0;
                    }
                    return (
                      <div key={title} className="panel p-6">
                        <p className="sidebar-label mb-3">{title}</p>
                        <div className="space-y-2">
                          {Object.entries(m).map(([k, v]) => (
                            <div key={k} className="flex justify-between text-sm font-body">
                              <span className="text-text-main">{labels[k] || k}</span>
                              <span className="text-text-muted">{Math.round(v.sum / v.total)}% ({v.total})</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Missed questions */}
                {results.some((r) => r.result && !r.result.correct) && (
                  <div className="panel p-6">
                    <p className="sidebar-label mb-3">Missed questions</p>
                    <div className="space-y-4">
                      {results.filter((r) => r.result && !r.result.correct).map((r, i) => (
                        <div key={i} className="pb-3 border-b last:border-0" style={{ borderColor: 'var(--card-border)' }}>
                          <p className="text-text-main text-sm font-body mb-1"><LatexText>{r.question.question_text}</LatexText></p>
                          <p className="text-red-400/80 text-xs font-body">Your answer: {r.answer}</p>
                          <p className="text-emerald-400/80 text-xs font-body">Correct: <LatexText>{r.question.answer}</LatexText></p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-3">
                  {results.some((r) => r.result && !r.result.correct) && (
                    <button className="btn-outline flex-1 py-2.5 text-sm" onClick={retryMissed}>Retry missed</button>
                  )}
                  <button className="btn-primary flex-1 py-2.5 text-sm" onClick={() => { setPhase('builder'); setResults([]); }}>
                    New test
                  </button>
                </div>
              </>
            )}
          </div>
        </PageTransition>
      }
    />
  );
}
