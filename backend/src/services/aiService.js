const { genAI } = require('../config/openai');
const { createWorker } = require('tesseract.js');

// ── Defensive JSON parse ──────────────────────────────────────────────────────
function parseJSON(text) {
  if (!text?.trim()) throw new Error('Gemini returned an empty response');
  const cleaned = text
    .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  try { return JSON.parse(cleaned); }
  catch { throw new Error(`Gemini returned non-JSON: ${cleaned.slice(0, 300)}`); }
}

// ── Retry wrapper — reads retryDelay from Gemini 429 errors ──────────────────
async function withRetry(fn, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); }
    catch (err) {
      const msg = err.message || '';
      const delayMatch = msg.match(/"retryDelay":"(\d+)s"/);
      const waitSec = delayMatch ? parseInt(delayMatch[1]) : (i + 1) * 2;
      const isDaily = msg.includes('PerDay');
      const isRetryable = (msg.includes('429') || msg.includes('503') || msg.includes('500')) && !isDaily;
      if (isDaily) throw new Error(
        'Gemini daily quota exhausted. Create a second API key at aistudio.google.com or wait until tomorrow.'
      );
      if (!isRetryable || i === retries - 1) throw err;
      await new Promise(r => setTimeout(r, waitSec * 1000));
    }
  }
}

// ── Helper: model for plain-text responses ────────────────────────────────────
function textModel(systemInstruction, temperature = 0.4) {
  return genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction,
    generationConfig: { temperature },
  });
}

// ── Helper: model that returns JSON ──────────────────────────────────────────
function jsonModel(systemInstruction, temperature = 0.3) {
  return genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction,
    generationConfig: { temperature, responseMimeType: 'application/json' },
  });
}

// ── CONCEPT EXTRACTION ────────────────────────────────────────────────────────
async function extractConcepts(text) {
  return withRetry(async () => {
    const truncated = text.slice(0, 12000);

    const model = jsonModel(
      `You are an educational content analyser. Extract the key concepts from study material.
Return ONLY valid JSON in this exact shape: {"concepts": [{"name": "string", "difficulty": 1}]}
Difficulty: 1=introductory, 3=intermediate, 5=advanced.
Extract 4–12 concepts maximum. Focus on testable knowledge, not headings or metadata.`
    );

    const result = await model.generateContent(`Study material:\n\n${truncated}`);
    const parsed = parseJSON(result.response.text());
    return parsed.concepts || [];
  });
}

// ── LOCAL OCR via tesseract.js (replaces Gemini Vision for images) ────────────
async function extractTextFromImage(buffer, mimeType) {
  const worker = await createWorker('eng');
  try {
    const { data: { text } } = await worker.recognize(buffer);
    return text;
  } finally {
    await worker.terminate();
  }
}

// ── QUESTION GENERATION ───────────────────────────────────────────────────────
async function generateQuestion(concept, difficulty, tacType, context = '') {
  return withRetry(async () => {
    const tacInstructions = {
      K: 'a definition/recall question that tests whether the student knows the concept',
      A: 'a step-by-step application question where the student must use the concept to solve a concrete problem',
      T: 'a multi-step thinking question that requires higher-order reasoning or novel problem-solving',
      C: 'a communication question asking the student to explain the concept clearly in their own words',
    };

    const difficultyDesc = ['', 'very easy (introductory)', 'easy', 'medium', 'hard', 'very hard (expert level)'][difficulty] || 'medium';

    const model = jsonModel(
      `You are an expert teacher creating exam questions. Always return valid JSON.
JSON shape: {"text": "question", "answer": "correct answer", "explanation": "step-by-step solution", "hint": "one helpful hint"}
Rules: Be precise. Explanation must be detailed enough that a student understands every step.`,
      0.7
    );

    const result = await model.generateContent(
      `Create ${tacInstructions[tacType] || tacInstructions.K} about the concept: "${concept}".
Difficulty: ${difficultyDesc} (${difficulty}/5).
${context ? `Context from study material:\n${context.slice(0, 2000)}` : ''}`
    );

    const parsed = parseJSON(result.response.text());
    return {
      text: parsed.text,
      answer: parsed.answer,
      explanation: parsed.explanation,
      hint: parsed.hint || 'Review the core definition of this concept.',
    };
  });
}

// ── ANSWER GRADING ────────────────────────────────────────────────────────────
async function gradeAnswer(questionText, correctAnswer, studentAnswer) {
  return withRetry(async () => {
    const model = jsonModel(
      `You are a strict but fair academic grader. Grade student answers and return JSON.
JSON shape: {"score": 0, "correct": false, "feedback": "detailed feedback explaining what was right and wrong", "hint": "one specific hint for improvement"}
Score guide: 90-100=excellent, 70-89=good, 50-69=partial, 0-49=incorrect.
correct=true only if score >= 70.`,
      0.2
    );

    const result = await model.generateContent(
      `Question: ${questionText}\n\nCorrect answer: ${correctAnswer}\n\nStudent's answer: ${studentAnswer}\n\nGrade this response.`
    );

    const parsed = parseJSON(result.response.text());
    return {
      score: Math.max(0, Math.min(100, Math.round(parsed.score))),
      correct: Boolean(parsed.correct),
      feedback: parsed.feedback,
      hint: parsed.hint,
    };
  });
}

// ── CONCEPT EXPLANATION ───────────────────────────────────────────────────────
async function explainConcept(concept, context = '') {
  return withRetry(async () => {
    const model = textModel(
      'You are a patient, brilliant tutor. Explain concepts clearly with examples. Use plain language. Include a real-world analogy.',
      0.5
    );

    const result = await model.generateContent(
      `Explain "${concept}" thoroughly.${context ? ` Context: ${context.slice(0, 1000)}` : ''}`
    );

    return result.response.text();
  });
}

// ── AI TUTOR CHAT ─────────────────────────────────────────────────────────────
async function chat(messages) {
  return withRetry(async () => {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      systemInstruction: 'You are an encouraging, knowledgeable study tutor. Help students understand concepts without giving away exam answers directly. Ask guiding questions when appropriate.',
      generationConfig: { temperature: 0.6 },
    });

    const history = messages.slice(0, -1).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const chatSession = model.startChat({ history });
    const lastMessage = messages[messages.length - 1].content;
    const result = await chatSession.sendMessage(lastMessage);

    return result.response.text();
  });
}

module.exports = { extractConcepts, extractTextFromImage, generateQuestion, gradeAnswer, explainConcept, chat };

