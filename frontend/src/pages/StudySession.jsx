import React, { useState, useRef } from 'react';
import DashboardLayout from '../layouts/DashboardLayout';
import LeftSidebar from '../components/layout/LeftSidebar';
import RightSidebar from '../components/layout/RightSidebar';
import { questionService } from '../services/questionService';
import { aiService } from '../services/aiService';
import QuestionCard from '../components/learning/QuestionCard';
import AnswerInput from '../components/learning/AnswerInput';
import FeedbackPanel from '../components/learning/FeedbackPanel';
import StudyPlanScreen from '../components/learning/StudyPlanScreen';

export default function StudySession() {
  const [showPlan, setShowPlan]         = useState(true);
  const [selectedConcept, setSelectedConcept] = useState('');
  const [selectedTac, setSelectedTac]   = useState('K');
  const [difficulty, setDifficulty]     = useState(2);
  const [questionType, setQuestionType] = useState('short_answer');
  const [selectedOption, setSelectedOption] = useState(null);
  const [question, setQuestion]         = useState(null);
  const [feedback, setFeedback]         = useState(null);
  const [loadingQ, setLoadingQ]         = useState(false);
  const [loadingGrade, setLoadingGrade] = useState(false);
  const [sessionLog, setSessionLog]     = useState([]);
  const [explanation, setExplanation]   = useState('');
  const [showExplainModal, setShowExplainModal] = useState(false);
  const startTime = useRef(null);

  async function generateQuestion(concept, tac, diff) {
    const c = concept || selectedConcept || 'General knowledge';
    const t = tac || selectedTac;
    const d = diff || difficulty;
    setLoadingQ(true);
    setFeedback(null);
    setExplanation('');
    setQuestion(null);
    setSelectedOption(null);
    startTime.current = Date.now();
    try {
      const { question: q } = await questionService.generate(c, d, t, questionType);
      setQuestion(q);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingQ(false);
    }
  }

  function handlePlanStart(concept, tac, diff) {
    setSelectedConcept(concept);
    setSelectedTac(tac);
    setDifficulty(diff);
    setShowPlan(false);
    generateQuestion(concept, tac, diff);
  }

  async function handleSelectOption(letter) {
    if (selectedOption || !question) return;
    setSelectedOption(letter);
    setLoadingGrade(true);
    const timeTaken = Math.round((Date.now() - startTime.current) / 1000);
    try {
      const result = await questionService.submit(question.id, letter, timeTaken, question.concept_name);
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

  return (
    <DashboardLayout
      showSearch
      left={
        <LeftSidebar
          mode="session"
          tacType={selectedTac}
          onTacChange={setSelectedTac}
          questionType={questionType}
          onQuestionTypeChange={setQuestionType}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          onGenerateQuiz={() => { setShowPlan(true); setQuestion(null); setFeedback(null); }}
        />
      }
      right={
        <RightSidebar
          mode="session"
          answered={sessionLog.length}
          total={sessionLog.length + (question ? 1 : 0)}
          currentConcept={question?.concept_name || selectedConcept}
          onSimilarQuestion={() => generateQuestion()}
          onExplainMistake={handleExplainMistake}
          onSaveToReview={handleSaveToReview}
        />
      }
      center={
        <div className="max-w-2xl mx-auto px-6 py-6 space-y-4 animate-fade-in">

          {/* Study Plan Screen */}
          {showPlan && !loadingQ && (
            <StudyPlanScreen onStart={handlePlanStart} />
          )}

          {/* Loading skeleton */}
          {loadingQ && (
            <div className="rounded-2xl p-6 space-y-4" style={{ background: 'rgba(19,27,46,0.6)', border: '1px solid rgba(255,255,255,0.05)' }}>
              <div className="skeleton h-3 w-24 rounded-full" />
              <div className="skeleton h-4 w-full rounded-full" />
              <div className="skeleton h-4 w-4/5 rounded-full" />
              <div className="skeleton h-24 w-full rounded-xl mt-4" />
            </div>
          )}

          {/* Question + Answer + Feedback */}
          {question && !loadingQ && (
            <>
              <QuestionCard
                question={question}
                questionNumber={sessionLog.length + 1}
                onSelectOption={handleSelectOption}
                selectedOption={selectedOption}
              />
              {!feedback && (
                <AnswerInput
                  onSubmit={handleSubmit}
                  loading={loadingGrade}
                  questionType={question.question_type}
                />
              )}
              {feedback && (
                <FeedbackPanel
                  feedback={feedback}
                  concept={question.concept_name}
                  onNext={() => generateQuestion()}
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
