const { genAI, keyManager } = require('../config/openai');
const { createWorker } = require('tesseract.js');

// ── Model selection (can be changed at runtime via /ai/set-model) ─────────────
const AVAILABLE_MODELS = [
  // Gemini 3 series
  { id: 'gemini-3.1-pro-preview',        label: 'Gemini 3.1 Pro (Preview)'        },
  { id: 'gemini-3-flash-preview',        label: 'Gemini 3 Flash (Preview)'        },
  { id: 'gemini-3.1-flash-lite-preview', label: 'Gemini 3.1 Flash Lite (Preview)' },
  // Gemini 2.5 series
  { id: 'gemini-2.5-pro',                label: 'Gemini 2.5 Pro'                  },
  { id: 'gemini-2.5-flash',              label: 'Gemini 2.5 Flash'                },
  { id: 'gemini-2.5-flash-lite',         label: 'Gemini 2.5 Flash Lite'           },
  // Gemini 2.0 series
  { id: 'gemini-2.0-flash',              label: 'Gemini 2.0 Flash'                },
  { id: 'gemini-2.0-flash-lite',         label: 'Gemini 2.0 Flash Lite'           },
];
let activeModel = 'gemini-2.5-flash-lite';
function setModel(id) {
  if (AVAILABLE_MODELS.find((m) => m.id === id)) { activeModel = id; return true; }
  return false;
}
function getModel() { return activeModel; }
function getAvailableModels() { return AVAILABLE_MODELS; }

// ── Defensive JSON parse ──────────────────────────────────────────────────────
function parseJSON(text) {
  if (!text?.trim()) throw new Error('Gemini returned an empty response');
  const cleaned = text
    .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  try { return JSON.parse(cleaned); }
  catch { throw new Error(`Gemini returned non-JSON: ${cleaned.slice(0, 300)}`); }
}

// ── Retry wrapper — auto-rotates API key on quota errors ─────────────────────
async function withRetry(fn, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try { return await fn(); }
    catch (err) {
      const msg = err.message || '';
      const delayMatch = msg.match(/"retryDelay":"(\d+)s"/);
      const waitSec = delayMatch ? parseInt(delayMatch[1]) : (i + 1) * 2;
      const isQuota = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
      const isDaily = msg.includes('PerDay');
      const isRetryable = (isQuota || msg.includes('503') || msg.includes('500'));

      // On quota/rate-limit: try rotating to next key first
      if (isQuota && keyManager.rotate()) {
        console.warn('[AI] Quota hit — rotated to next API key, retrying immediately');
        continue; // retry with new key without sleeping
      }
      if (isDaily && !keyManager.rotate()) throw new Error(
        'All Gemini API keys exhausted for today. Add more keys (GEMINI_API_KEY_2, GEMINI_API_KEY_3) or wait until tomorrow.'
      );
      if (!isRetryable || i === retries - 1) throw err;
      await new Promise(r => setTimeout(r, waitSec * 1000));
    }
  }
}

// ── Helper: model for plain-text responses ────────────────────────────────────
function textModel(systemInstruction, temperature = 0.4) {
  return genAI.getGenerativeModel({
    model: activeModel,
    systemInstruction,
    generationConfig: { temperature },
  });
}

// ── Helper: model that returns JSON ──────────────────────────────────────────
function jsonModel(systemInstruction, temperature = 0.3) {
  return genAI.getGenerativeModel({
    model: activeModel,
    systemInstruction,
    generationConfig: { temperature, responseMimeType: 'application/json' },
  });
}

// ── CONCEPT EXTRACTION ────────────────────────────────────────────────────────
async function extractConcepts(text) {
  return withRetry(async () => {
    const truncated = text.slice(0, 12000);

    const model = jsonModel(
      `You are an educational content analyser. Extract ALL distinct concepts, topics, and themes from the study material provided.
Return ONLY valid JSON in this exact shape: {"concepts": [{"name": "string", "difficulty": 1}]}
Rules:
- Extract every specific, learnable topic the material covers (aim for 5-20 concepts)
- Each concept name must be specific and meaningful (e.g. "Newton's Second Law", not "Physics")
- Difficulty: 1=introductory, 3=intermediate, 5=advanced
- If the material genuinely contains no learnable content, return {"concepts": []}`
    );

    const result = await model.generateContent(`Study material:\n\n${truncated}`);
    const parsed = parseJSON(result.response.text());

    if (!parsed?.concepts || !Array.isArray(parsed.concepts)) {
      throw new Error('Concept extraction returned invalid format');
    }

    return parsed.concepts;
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
async function generateQuestion(concept, difficulty, tacType, context = '', questionType = 'short_answer') {
  return withRetry(async () => {
    const TAC_POOL = ['K', 'A', 'T', 'C'];
    const resolvedTac = tacType === 'M'
      ? TAC_POOL[Math.floor(Math.random() * TAC_POOL.length)]
      : (tacType || 'K');

    // If no question type specified, pick natural type for the TAC
    const defaultByTac = { K: 'mcq', A: 'short_answer', T: 'multi_step', C: 'written' };
    const TYPE_POOL = ['short_answer', 'mcq', 'written', 'multi_step'];
    const resolvedType = questionType === 'mixed'
      ? TYPE_POOL[Math.floor(Math.random() * TYPE_POOL.length)]
      : (questionType || defaultByTac[resolvedTac] || 'short_answer');

    const tacInstructions = {
      K: 'a Knowledge & Understanding question — routine and procedural, exactly like worked examples from class notes. Test recall of facts, terminology, definitions, or standard step-by-step procedures (e.g. solve a linear inequality, perform long division, list properties of a concept). No tricks, no novel context — the student should recognise the procedure immediately.',
      T: 'a Thinking question — non-routine and multi-step. The student must devise a plan, combine multiple concepts, and reason creatively. Examples: form a conjecture from a pattern, translate a complex word problem into an equation and solve it, identify restrictions on a domain, work backwards from a result. The problem should NOT look like a textbook example.',
      A: 'an Application question — take a concept the student knows and apply it to a new real-world scenario they have not seen before. The scenario should be concrete and grounded (e.g. use a rational function to model a physical situation, apply a geometric proportion to a design problem, use a profit/cost function in an economics context). The student must recognise which concept applies and transfer it.',
      C: 'a Communication question — assess how clearly and precisely the student can explain mathematical reasoning, use correct notation, and compare or justify ideas. Examples: explain what a result means in plain language, compare two graphs using specific mathematical terminology, justify a step in a solution, represent a solution using a required format such as an interval chart or number line with all notation clearly shown.',
    };

    const typeInstructions = {
      mcq: 'Generate 4 plausible answer options (A/B/C/D) where only one is correct. JSON shape: {"text":"...","options":{"A":"...","B":"...","C":"...","D":"..."},"correct_option":"B","answer":"full correct answer","explanation":"step-by-step","hint":"..."}',
      short_answer: 'JSON shape: {"text":"...","answer":"correct answer","explanation":"step-by-step solution","hint":"one helpful hint"}',
      written: 'This is an open-ended communication question. Evaluate on reasoning quality, not exactness. JSON shape: {"text":"...","answer":"model answer showing good reasoning","explanation":"what makes a strong response","hint":"one helpful hint"}',
      multi_step: 'Break the problem into numbered steps. JSON shape: {"text":"...","answer":"final answer","explanation":"1. First step\\n2. Second step\\n3. Third step","hint":"one helpful hint"}',
    };

    const difficultyDesc = ['', 'very easy (introductory)', 'easy', 'medium', 'hard', 'very hard (expert level)'][difficulty] || 'medium';

    const model = jsonModel(
      `You are an expert teacher creating exam questions. Always return valid JSON.
${typeInstructions[resolvedType] || typeInstructions.short_answer}
Rules: Be precise. Explanation must be detailed enough that a student understands every step.
Use LaTeX notation for all mathematical expressions: $...$ for inline math, $$...$$ for block equations.`,
      0.7
    );

    const result = await model.generateContent(
      `Create ${tacInstructions[resolvedTac]} about the concept: "${concept}".
Question format: ${resolvedType}.
Difficulty: ${difficultyDesc} (${difficulty}/5).
${context ? `Context from study material:\n${context.slice(0, 2000)}` : ''}`
    );

    const parsed = parseJSON(result.response.text());
    return {
      text: parsed.text,
      options: parsed.options || null,
      correct_option: parsed.correct_option || null,
      answer: parsed.answer,
      explanation: parsed.explanation,
      hint: parsed.hint || 'Review the core definition of this concept.',
      tacType: resolvedTac,
      questionType: resolvedType,
    };
  });
}

// ── ANSWER GRADING ────────────────────────────────────────────────────────────
async function gradeAnswer(questionText, correctAnswer, studentAnswer, questionType = 'short_answer', correctOption = null) {
  // MCQ: local comparison — no AI call needed
  if (questionType === 'mcq' && correctOption) {
    const isCorrect = studentAnswer.trim().toUpperCase() === correctOption.toUpperCase();
    return {
      score: isCorrect ? 100 : 0,
      correct: isCorrect,
      feedback: isCorrect
        ? `Correct! The answer is ${correctOption}: ${correctAnswer}`
        : `Incorrect. The correct answer was ${correctOption}: ${correctAnswer}`,
      hint: isCorrect ? '' : 'Review this concept and try to understand why the correct option is right.',
    };
  }

  const rubricExtra = questionType === 'written'
    ? 'This is a communication question. Evaluate on reasoning quality, use of correct terminology, and clarity of explanation. Award partial credit generously for good reasoning.'
    : '';

  return withRetry(async () => {
    const model = jsonModel(
      `You are a strict but fair academic grader. Grade student answers and return JSON.
JSON shape: {"score": 0, "correct": false, "feedback": "detailed feedback explaining what was right and wrong", "hint": "one specific hint for improvement"}
Score guide: 90-100=excellent, 70-89=good, 50-69=partial, 0-49=incorrect.
correct=true only if score >= 70.
Use LaTeX notation for all mathematical expressions: $...$ for inline math, $$...$$ for block equations.
${rubricExtra}`,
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
      'You are a patient, brilliant tutor. Explain concepts clearly with examples. Use plain language. Include a real-world analogy. Use LaTeX notation for all mathematical expressions: $...$ for inline math, $$...$$ for block equations.',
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
      model: activeModel,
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

// ── STUDY PLAN GENERATION ─────────────────────────────────────────────────────
async function generateStudyPlan(concepts) {
  // concepts: [{name, avg_score, difficulty_level, attempt_count}]
  return withRetry(async () => {
    const model = jsonModel(
      `You are a personalized academic coach. Given a student's performance data, create a prioritized study plan.
Return ONLY valid JSON: {"plan": [{"concept":"string","reason":"1 sentence why to study this now","suggestedTac":"K"|"A"|"T"|"C","suggestedDifficulty":1}]}
Rules:
- Prioritize concepts with low avg_score (below 50 = urgent, 50-70 = review, above 70 = refresh)
- suggestedTac: weak concepts → "K" (build recall first), mid → "A", strong → "T"
- suggestedDifficulty: match to their current level, bump up 1 if score > 70
- Return at most 5 items. Keep reasons short and motivating.`
    );

    const input = concepts.slice(0, 10).map((c) =>
      `${c.name}: score=${c.avg_score ?? 'no data'}%, level=${c.difficulty_level ?? 2}, attempts=${c.attempt_count ?? 0}`
    ).join('\n');

    const result = await model.generateContent(`Student performance:\n${input}`);
    const parsed = parseJSON(result.response.text());
    return parsed.plan || [];
  });
}

module.exports = { extractConcepts, extractTextFromImage, generateQuestion, gradeAnswer, explainConcept, chat, generateStudyPlan, setModel, getModel, getAvailableModels };

