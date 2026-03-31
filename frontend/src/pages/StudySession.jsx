import React, { useState, useEffect, useRef } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import LeftSidebar from '../components/layout/LeftSidebar';
import RightSidebar from '../components/layout/RightSidebar';
import { questionService } from '../services/questionService';
import { performanceService } from '../services/performanceService';
import { aiService } from '../services/aiService';
import QuestionCard from '../components/learning/QuestionCard';
import AnswerInput from '../components/learning/AnswerInput';
import FeedbackPanel from '../components/learning/FeedbackPanel';

const TAC_LABELS = { K: 'Knowledge', A: 'Application', T: 'Thinking', C: 'Communication' };

export default function StudySession() {
  const [concepts, setConcepts]         = useState([]);
  const [selectedConcept, setSelectedConcept] = useState('');
  const [selectedTac, setSelectedTac]   = useState('K');
  const [difficulty, setDifficulty]     = useState(2);
  const [question, setQuestion]         = useState(null);
  const [feedback, setFeedback]         = useState(null);
  const [loadingQ, setLoadingQ]         = useState(false);
  const [loadingGrade, setLoadingGrade] = useState(false);
  const [sessionLog, setSessionLog]     = useState([]);
  const [explanation, setExplanation]   = useState('');
  const [showExplainModal, setShowExplainModal] = useState(false);
  const startTime = useRef(null);

  useEffect(() => {
    performanceService.getConcepts()
      .then((d) => {
        const names = [...new Set((d.concepts || []).map((c) => c.name))];
        setConcepts(names);
        if (names.length > 0) setSelectedConcept(names[0]);
      })
      .catch(console.error);
  }, []);

  async function generateQuestion() {
    if (!selectedConcept && concepts.length === 0) return;
    setLoadingQ(true);
    setFeedback(null);
    setExplanation('');
    setQuestion(null);
    startTime.current = Date.now();
    try {
      const { question: q } = await questionService.generate(
        selectedConcept || 'General knowledge',
        difficulty,
        selectedTac || undefined
      );
      setQuestion(q);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingQ(false);
    }
  }

  async function handleSubmit(answer) {
    if (!question || !answer.trim()) return;
    setLoadingGrade(true);
    const timeTaken = Math.round((Date.now() - startTime.current) / 1000);
    try {
      const result = await questionService.submit(question.id, answer, timeTaken, question.concept_name);
      setFeedback(result);
      setDifficulty(result.new_difficulty || difficulty);
      setSessionLog((prev) => [
        { question: question.question_text, score: result.score, concept: question.concept_name, tac: question.tac_type },
        ...prev,
      ]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingGrade(false);
    }
  }

  async function handleExplainMistake() {
    if (!question) return;
    try {
      const { explanation: exp } = await aiService.explain(question.concept_name);
      setExplanation(exp);
      setShowExplainModal(true);
    } catch (err) { console.error(err); }
  }

  async function handleSimilarQuestion() {
    await generateQuestion();
  }

  function handleSaveToReview() {
    if (!question || !feedback) return;
    const deck = JSON.parse(localStorage.getItem('review_deck') || '[]');
    deck.push({
      concept: question.concept_name,
      question: question.question_text,
      answer: feedback.correct_answer,
      score: feedback.score,
      savedAt: new Date().toISOString(),
    });
    localStorage.setItem('review_deck', JSON.stringify(deck));
  }

  const sessionAvg = sessionLog.length
    ? Math.round(sessionLog.reduce((s, l) => s + l.score, 0) / sessionLog.length)
    : null;

  return (
    <DashboardLayout
      showSearch
      left={
        <LeftSidebar
          mode="session"
          tacType={selectedTac}
          onTacChange={setSelectedTac}
          onGenerateQuiz={generateQuestion}
        />
      }
      right={
        <RightSidebar
          mode="session"
          answered={sessionLog.length}
          total={sessionLog.length + (question ? 1 : 0)}
          onSimilarQuestion={handleSimilarQuestion}
          onExplainMistake={handleExplainMistake}
          onSaveToReview={handleSaveToReview}
        />
      }
      center={
        <div className="max-w-2xl mx-auto px-6 py-6 space-y-4 animate-fade-in">

          {/* Start state */}
          {!question && !loadingQ && (
            <div
              className="rounded-2xl p-10 text-center"
              style={{ background: 'rgba(19,27,46,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}
            >
              <span
                className="material-symbols-outlined text-primary/60 mb-4 block"
                style={{ fontSize: 48, fontVariationSettings: "'FILL' 0, 'wght' 200" }}
              >
                school
              </span>
              <p className="font-display text-2xl text-text-main italic mb-2">
                {concepts.length === 0 ? 'Ready to learn?' : `Study ${selectedConcept || 'your material'}`}
              </p>
              <p className="text-text-muted text-sm font-body mb-6">
                {concepts.length === 0
                  ? 'Upload a document in the sidebar, or enter any topic above.'
                  : `${selectedTac ? TAC_LABELS[selectedTac] : 'Adaptive'} · Difficulty ${difficulty}/5`}
              </p>

              {/* Concept selector if no concepts loaded */}
              {concepts.length === 0 && (
                <input
                  className="input-underline text-sm mb-4 max-w-xs mx-auto"
                  placeholder="Enter a topic…"
                  value={selectedConcept}
                  onChange={(e) => setSelectedConcept(e.target.value)}
                />
              )}

              <button
                className="btn-primary flex items-center gap-2 mx-auto"
                onClick={generateQuestion}
                disabled={!selectedConcept && concepts.length === 0}
              >
                <span className="material-symbols-outlined text-base">play_arrow</span>
                Generate Question
              </button>
            </div>
          )}

          {/* Loading skeleton */}
          {loadingQ && (
            <div
              className="rounded-2xl p-6 space-y-4"
              style={{ background: 'rgba(19,27,46,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}
            >
              <div className="skeleton h-3 w-24 rounded-full" />
              <div className="skeleton h-4 w-full rounded-full" />
              <div className="skeleton h-4 w-4/5 rounded-full" />
              <div className="skeleton h-24 w-full rounded-xl mt-4" />
            </div>
          )}

          {/* Question + Answer + Feedback */}
          {question && !loadingQ && (
            <>
              <QuestionCard question={question} questionNumber={sessionLog.length + 1} />
              {!feedback && <AnswerInput onSubmit={handleSubmit} loading={loadingGrade} />}
              {feedback && (
                <FeedbackPanel
                  feedback={feedback}
                  concept={question.concept_name}
                  onNext={generateQuestion}
                  onExplain={handleExplainMistake}
                  explanation={explanation}
                  showExplainModal={showExplainModal}
                  onCloseModal={() => setShowExplainModal(false)}
                />
              )}
            </>
          )}
        </div>
      }
    />
  );
}
