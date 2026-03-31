// index.ts — Shared TypeScript types for the frontend

export interface User {
  id: string
  name: string
  email: string
  created_at: string
}

export type TacType = 'K' | 'A' | 'T' | 'C'
export type Difficulty = 1 | 2 | 3 | 4 | 5
export type DocumentStatus = 'pending' | 'processing' | 'done' | 'error'
export type QuestionType = 'open' | 'mcq'

export interface Question {
  id: string
  text: string
  answer: string
  explanation: string
  hint: string
  difficulty: Difficulty
  tac_type: TacType
  question_type: QuestionType
  concept: string
  options?: string[] // MCQ only
}

export interface EvaluationResult {
  score: number           // 0–100
  correct: boolean
  feedback: string
  mistakes: string[]
  hint: string
  correct_answer: string
  explanation: string
}

export interface Document {
  id: string
  name: string
  file_type: string
  status: DocumentStatus
  concept_count: number
  created_at: string
}

export interface Concept {
  id: string
  document_id: string
  name: string
  difficulty: Difficulty
}

export interface SkillProfile {
  concept: string
  knowledge_score: number      // K type avg (0–100)
  application_score: number    // A type avg (0–100)
  thinking_score: number       // T type avg (0–100)
  communication_score: number  // C type avg (0–100)
  overall_score: number        // weighted average
  difficulty_level: Difficulty
  attempt_count: number
}

export interface Attempt {
  id: string
  question_id: string
  answer: string
  correct: boolean
  score: number
  time_taken: number  // seconds
  created_at: string
}

export interface Session {
  id: string
  concept: string
  questions_answered: number
  avg_score: number
  date: string
}
