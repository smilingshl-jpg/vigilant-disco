const { genAI, keyManager } = require('../config/gemini');
const { createWorker } = require('tesseract.js');
const crypto = require('crypto');

// ── Model selection (can be changed at runtime via /ai/set-model) ─────────────
const AVAILABLE_MODELS = [
  // Gemini 3 series
  { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro (Preview)' },
  { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash (Preview)' },
  { id: 'gemini-3.1-flash-lite-preview', label: 'Gemini 3.1 Flash Lite (Preview)' },
  // Gemini 2.5 series
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro' },
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite' },
  // Gemini 2.0 series
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
  { id: 'gemini-2.0-flash-lite', label: 'Gemini 2.0 Flash Lite' },
];
let activeModel = 'gemini-2.5-flash-lite';
function setModel(id) {
  if (AVAILABLE_MODELS.find((m) => m.id === id)) { activeModel = id; return true; }
  return false;
}
function getModel() { return activeModel; }
function getAvailableModels() { return AVAILABLE_MODELS; }

// ponytail: in-memory TTL cache — lost on restart, per-process only.
// Upgrade: Redis if cache must survive restarts or scale past 1 process.
// ── Simple TTL cache for AI responses ─────────────────────────────────────────
class TTLCache {
  constructor(ttlMs) { this._store = new Map(); this._ttl = ttlMs; }
  get(key) {
    const e = this._store.get(key);
    if (!e) return null;
    if (Date.now() - e.ts > this._ttl) { this._store.delete(key); return null; }
    return e.val;
  }
  set(key, val) { this._store.set(key, { val, ts: Date.now() }); }
}
const explainCache = new TTLCache(24 * 60 * 60 * 1000);    // 24h — concepts don't change
const studyPlanCache = new TTLCache(10 * 60 * 1000);       // 10min — perf data changes slowly
const learningPathCache = new TTLCache(10 * 60 * 1000);    // 10min — same cadence as plans

// In-flight dedup: same cache key → share the pending promise
const _inflight = new Map();
async function deduped(key, fn) {
  if (_inflight.has(key)) return _inflight.get(key);
  const p = Promise.resolve().then(fn).finally(() => _inflight.delete(key));
  _inflight.set(key, p);
  return p;
}

// Collision-resistant cache keys (R3)
function mkCacheKey(...parts) {
  return crypto.createHash('sha1').update(parts.join(':::')).digest('hex').slice(0, 20);
}

// ── Per-role model assignments (V2 #3 — runtime-configurable) ─────────────────
// ponytail: in-memory — resets to these defaults on restart. DB persistence
// only becomes worth it with multiple server processes.
const ROLE_MODELS = {
  grading: 'gemini-2.5-flash-lite',
  question: 'gemini-2.5-flash-lite',
  extraction: 'gemini-2.5-flash',
  studyPlan: 'gemini-2.5-flash',
  chat: 'gemini-2.5-flash',
  explanation: 'gemini-2.5-flash',
};

function setRoleModel(role, id) {
  if (!(role in ROLE_MODELS) || !AVAILABLE_MODELS.find((m) => m.id === id)) return false;
  ROLE_MODELS[role] = id;
  console.log(`[AI] role "${role}" now routed to ${id}`);
  return true;
}
function getRoleModels() { return { ...ROLE_MODELS }; }

// ── Fallback chain: if primary model quota-exhausts, try these in order ───────
const MODEL_FALLBACKS = {
  'gemini-3.1-pro-preview':       ['gemini-2.5-pro',       'gemini-2.5-flash',    'gemini-2.0-flash'],
  'gemini-3-flash-preview':       ['gemini-2.5-flash',     'gemini-2.0-flash'],
  'gemini-3.1-flash-lite-preview':['gemini-2.5-flash-lite','gemini-2.0-flash-lite','gemini-2.0-flash'],
  'gemini-2.5-pro':               ['gemini-2.5-flash',     'gemini-2.0-flash'],
  'gemini-2.5-flash':             ['gemini-2.0-flash',     'gemini-2.0-flash-lite'],
  'gemini-2.5-flash-lite':        ['gemini-2.0-flash-lite','gemini-2.0-flash'],
  'gemini-2.0-flash':             ['gemini-2.0-flash-lite'],
  'gemini-2.0-flash-lite':        [],
};

// Wraps a fn-factory(model) with automatic model fallback on quota exhaustion
const QUOTA_ERR = 'quota exceeded';
async function withModelFallback(primaryModel, fnFactory) {
  const chain = [primaryModel, ...(MODEL_FALLBACKS[primaryModel] || [])];
  for (let m = 0; m < chain.length; m++) {
    const model = chain[m];
    try {
      return await withRetry(fnFactory(model));
    } catch (err) {
      if (err.message.includes(QUOTA_ERR) && m < chain.length - 1) {
        console.warn(`[AI] ${model} quota exhausted — falling back to ${chain[m + 1]}`);
        continue;
      }
      throw err;
    }
  }
}

// ── Defensive JSON parse ──────────────────────────────────────────────────────
function parseJSON(text) {
  if (!text?.trim()) throw new Error('Gemini returned an empty response');
  const cleaned = text
    .replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
  try { return JSON.parse(cleaned); }
  catch {
    // Retry: escape bare backslashes from LaTeX (e.g. \sin, \frac) that break JSON.parse
    // Only escapes backslashes NOT already part of a valid JSON escape sequence
    try {
      const fixed = cleaned.replace(/\\(?!["\\/bfnrtu0-9])/g, '\\\\');
      return JSON.parse(fixed);
    } catch {
      throw new Error(`Gemini returned non-JSON: ${cleaned.slice(0, 300)}`);
    }
  }
}

// ── Retry wrapper — auto-rotates API key on quota errors ─────────────────────
async function withRetry(fn, retries = 3, maxRotations = 5) {
  let rotations = 0;
  for (let i = 0; i < retries; i++) {
    try { return await fn(); }
    catch (err) {
      const msg = err.message || '';
      const delayMatch = msg.match(/"retryDelay":"(\d+)s"/);
      const waitSec = delayMatch ? parseInt(delayMatch[1]) : (i + 1) * 2;
      const isQuota = msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED');
      const isDaily = msg.includes('PerDay');
      const isRetryable = (isQuota || msg.includes('503') || msg.includes('500'));

      if (isQuota && rotations < maxRotations && keyManager.rotate()) {
        console.warn('[AI] Quota hit — rotated to next API key, retrying immediately');
        rotations++;
        i--; // don't count rotation against retries
        continue;
      }
      if (isQuota || isDaily) throw new Error(
        'All Gemini API keys quota exceeded. Add more keys (GEMINI_API_KEY_2, GEMINI_API_KEY_3) or wait until tomorrow.'
      );
      if (!isRetryable || i === retries - 1) throw err;
      await new Promise(r => setTimeout(r, waitSec * 1000));
    }
  }
  throw new Error('All retry attempts exhausted without a successful response');
}

// Abort any Gemini call that hangs past 30s — otherwise the HTTP request
// (and the user's loading spinner) waits forever
const REQUEST_OPTS = { timeout: 30 * 1000 };

// ── Helper: model for plain-text responses ────────────────────────────────────
function textModel(systemInstruction, temperature = 0.4, model = activeModel) {
  return genAI.getGenerativeModel({
    model,
    systemInstruction,
    generationConfig: { temperature },
  }, REQUEST_OPTS);
}

// ── Helper: model that returns JSON ──────────────────────────────────────────
function jsonModel(systemInstruction, temperature = 0.3, model = activeModel) {
  return genAI.getGenerativeModel({
    model,
    systemInstruction,
    generationConfig: { temperature, responseMimeType: 'application/json' },
  }, REQUEST_OPTS);
}

// ── CONCEPT EXTRACTION ────────────────────────────────────────────────────────
async function extractConcepts(text) {
  return withModelFallback(ROLE_MODELS.extraction, (model) => async () => {
    const truncated = text.slice(0, 12000);
    const m = jsonModel(
      `You are an expert curriculum designer. Analyse the provided study material and extract every distinct, learnable concept it contains.

Output ONLY valid JSON matching this exact schema:
{"concepts": [{"name": "string", "difficulty": 1}]}

Rules:
- Each concept name must be a specific, testable topic (e.g. "Newton's Second Law", not "Forces")
- Granularity: one concept per idea — do not bundle multiple topics into one name
- Difficulty: 1=foundational, 2=introductory, 3=intermediate, 4=advanced, 5=expert
- Aim for 5–20 concepts; include ALL distinct topics, not just the most prominent ones
- If the material has no learnable content, return {"concepts": []}
- Do not include meta-topics like "Introduction", "Summary", or "Overview"`,
      0.2, model
    );
    const result = await m.generateContent(`Study material:\n\n${truncated}`);
    const parsed = parseJSON(result.response.text());
    if (!parsed?.concepts || !Array.isArray(parsed.concepts)) throw new Error('Concept extraction returned invalid format');
    return parsed.concepts;
  });
}

// ── QUESTION EXTRACTION FROM NOTES ───────────────────────────────────────────
// Finds questions EXPLICITLY written in the uploaded material — no generation.
async function extractQuestions(text, conceptNames) {
  return withModelFallback(ROLE_MODELS.extraction, (model) => async () => {
    const m = jsonModel(
      `You extract exam questions and practice problems that are explicitly written in study material.

Output ONLY valid JSON:
{"questions": [{"concept":"string","text":"string","answer":"string","explanation":"string","hint":"string","difficulty":1,"tac_type":"K","question_type":"short_answer"}]}

Strict rules — follow exactly:
- ONLY include questions that are literally present in the text (e.g. numbered problems, "Q:", "Exercise:", "Find...", "Calculate...", "Explain...", "Prove...", "Show that...")
- Copy the question text EXACTLY as it appears — do not paraphrase or reword
- Do NOT invent answers, explanations or hints — only include what the text provides; leave as empty string "" if not present
- concept must be one of the provided concept names — pick the closest match
- tac_type: K=recall/definition, A=apply to scenario, T=multi-step reasoning, C=explain/communicate
- question_type: short_answer, mcq, written, or multi_step
- difficulty: 1–5 based on complexity in the material
- If no explicit questions exist, return {"questions": []}`,
      0.0, model
    );
    const conceptList = conceptNames.slice(0, 20).join(', ');
    const result = await m.generateContent(`Concepts: ${conceptList}\n\nStudy material:\n${text.slice(0, 12000)}`);
    const parsed = parseJSON(result.response.text());
    return Array.isArray(parsed?.questions) ? parsed.questions : [];
  });
}

// ── LOCAL OCR via tesseract.js ────────────────────────────────────────────────
// createWorker runs recognition in its own worker thread — the event loop is
// NOT blocked during OCR (Issue #8's worker-thread item was already satisfied).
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
  const TAC_POOL = ['K', 'A', 'T', 'C'];
  const resolvedTac = tacType === 'M' ? TAC_POOL[Math.floor(Math.random() * TAC_POOL.length)] : (tacType || 'K');
  const defaultByTac = { K: 'mcq', A: 'short_answer', T: 'multi_step', C: 'written' };
  const TYPE_POOL = ['short_answer', 'mcq', 'written', 'multi_step'];
  const resolvedType = questionType === 'mixed' ? TYPE_POOL[Math.floor(Math.random() * TYPE_POOL.length)] : (questionType || defaultByTac[resolvedTac] || 'short_answer');

  const tacInstructions = {
    K: 'a Knowledge & Understanding question — routine and procedural, exactly like worked examples from class notes. Test recall of facts, terminology, definitions, or standard step-by-step procedures (e.g. solve a linear inequality, perform long division, list properties of a concept). No tricks, no novel context — the student should recognise the procedure immediately.',
    T: 'a Thinking question — non-routine and multi-step. The student must devise a plan, combine multiple concepts, and reason creatively. Examples: form a conjecture from a pattern, translate a complex word problem into an equation and solve it, identify restrictions on a domain, work backwards from a result. The problem should NOT look like a textbook example.',
    A: 'an Application question — take a concept the student knows and apply it to a new real-world scenario they have not seen before. The scenario should be concrete and grounded (e.g. use a rational function to model a physical situation, apply a geometric proportion to a design problem, use a profit/cost function in an economics context). The student must recognise which concept applies and transfer it.',
    C: 'a Communication question — assess how clearly and precisely the student can explain mathematical reasoning, use correct notation, and compare or justify ideas. Examples: explain what a result means in plain language, compare two graphs using specific mathematical terminology, justify a step in a solution, represent a solution using a required format such as an interval chart or number line with all notation clearly shown.',
  };
  const typeInstructions = {
    mcq: 'Generate 4 plausible answer options (A/B/C/D) where only one is correct. JSON shape: {"text":"...","options":{"A":"...","B":"...","C":"...","D":"..."},"correct_option":"B","answer":"full correct answer","explanation":"1–2 sentences why correct answer is right","hint":"..."}',
    short_answer: 'JSON shape: {"text":"...","answer":"correct answer","explanation":"2–3 sentence solution","hint":"one helpful hint"}',
    written: 'Open-ended communication question. JSON shape: {"text":"...","answer":"model answer showing good reasoning","explanation":"2 sentences on what a strong response includes","hint":"one helpful hint"}',
    multi_step: 'Break into 3 steps max. JSON shape: {"text":"...","answer":"final answer","explanation":"1. One sentence\\n2. One sentence\\n3. One sentence","hint":"one helpful hint"}',
  };
  const difficultyDesc = ['', 'very easy (introductory)', 'easy', 'medium', 'hard', 'very hard (expert level)'][difficulty] || 'medium';

  return withModelFallback(ROLE_MODELS.question, (model) => async () => {
    const m = jsonModel(
      `You are an expert examiner. Create a single exam-quality question and return ONLY valid JSON.

${typeInstructions[resolvedType] || typeInstructions.short_answer}

Quality rules:
- The question text must NOT simply restate the concept name — it must require actual thinking
- Explanation: max 3 steps, each one sentence. Cover only what's essential to understand the answer.
- Hint must be a single actionable clue (not the answer itself)
- ALSO include "hints": an array of exactly 3 progressively more revealing hints — [gentle nudge, narrower clue, strong pointer]. None may state the answer.
- For multi_step: number each step, max 3 steps, each ≤1 sentence
- For written: model answer should demonstrate strong reasoning, not just a list of facts
- Use LaTeX for ALL maths: $...$ for inline, $$...$$ for display equations
- Never generate trick questions or ambiguous phrasing`,
      0.7, model
    );
    const result = await m.generateContent(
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
      hints: Array.isArray(parsed.hints) && parsed.hints.length ? parsed.hints.slice(0, 3) : null,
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
      verdict: isCorrect ? `Correct! You identified the right answer: ${correctOption}.` : null,
      gap: isCorrect ? null : `The correct answer was ${correctOption}: ${correctAnswer}`,
      source_note: `From the question: ${correctAnswer}`,
      hint: isCorrect ? '' : 'Review this concept and try to understand why the correct option is right.',
    };
  }

  // Type-specific instruction for grading emphasis
  const typeInstructions = {
    short_answer: 'Focus your verdict/gap on factual accuracy — what concept was correct and what fact/step was missing.',
    written: 'Focus your verdict/gap on reasoning quality and communication clarity, not exact wording. Award credit for sound reasoning.',
    multi_step: 'In the gap field, identify the specific step number that was wrong and explain why (e.g., "Step 2 was incorrect because..."). In verdict, list which steps were correct.',
  };
  const typeInstruction = typeInstructions[questionType] || '';

  return withModelFallback(ROLE_MODELS.grading, (model) => async () => {
    const m = jsonModel(
      `You are a strict but fair academic grader. Evaluate the student's answer and return ONLY valid JSON.

Output schema: {"score": 0, "correct": false, "verdict": "string|null", "gap": "string|null", "source_note": "string", "hint": "string"}

Scoring rubric:
- 90–100: Complete, accurate, well-reasoned answer
- 70–89: Mostly correct with minor gaps or imprecision
- 50–69: Partially correct — key idea present but incomplete or contains errors
- 20–49: Attempt made but fundamentally incorrect
- 0–19: Off-topic, no attempt, or completely wrong

Field rules:
- verdict: What the student correctly identified or did well (1 sentence). Null if score = 0.
- gap: What was missing, incomplete, or wrong (1–2 sentences). Null if score = 100. ${typeInstruction ? `For ${questionType}: ${typeInstruction}` : ''}
- source_note: Distill the key point from the correct answer in 1–2 sentences, as if quoting from study notes. Always present and specific.
- hint: One concrete next step the student should take to improve. Never reveal the full answer.
- correct = true only when score >= 70
- Use LaTeX for maths: $...$ inline, $$...$$ display`,
      0.1, model
    );
    const result = await m.generateContent(
      `Question: ${questionText}\n\nCorrect answer: ${correctAnswer}\n\nStudent's answer: ${studentAnswer}\n\nGrade this response.`
    );
    const parsed = parseJSON(result.response.text());
    return {
      score: Math.max(0, Math.min(100, Math.round(parsed.score))),
      correct: Boolean(parsed.correct),
      verdict: parsed.verdict || null,
      gap: parsed.gap || null,
      source_note: parsed.source_note || 'Review the correct answer and study notes.',
      hint: parsed.hint || '',
    };
  });
}

// ── CONCEPT EXPLANATION ───────────────────────────────────────────────────────
async function explainConcept(concept, context = '', sources = null) {
  // sources (V3 #2): note chunks from vector search — locks the answer to them
  const grounded = Array.isArray(sources) && sources.length > 0;
  const ck = mkCacheKey(grounded ? 'g' : '', concept, grounded ? sources[0] : context.slice(0, 200));
  const cached = explainCache.get(ck);
  if (cached) return cached;

  const result = await deduped(ck, () => withModelFallback(ROLE_MODELS.explanation, (model) => async () => {
    const m = textModel(
      `You are a helpful tutor. Explain concepts simply and clearly.

Use this structure, each section strictly concise:
1. WHAT IT IS — 1–2 sentences max
2. THINK OF IT LIKE — 1 sentence analogy
3. EXAMPLE — 2–3 lines max
4. REMEMBER — 1 sentence, the single most important point

Rules:
- Plain language, no jargon unless defined
- Get to the point — no filler
- Use LaTeX for maths: $...$ inline, $$...$$ display${grounded ? `
- Answer ONLY using the [SOURCE CONTEXT] from the student's own notes. Do not use outside knowledge.
- If the source context does not cover something, say plainly: "This is not covered in your notes."` : ''}`,
      0.5, model
    );
    const result = await m.generateContent(
      grounded
        ? `Explain "${concept}".\n\n[SOURCE CONTEXT]\n${sources.join('\n---\n').slice(0, 4000)}`
        : `Explain "${concept}".${context ? ` Context: ${context.slice(0, 500)}` : ''}`
    );
    return result.response.text();
  }));

  explainCache.set(ck, result);
  return result;
}

// ── AI TUTOR CHAT ─────────────────────────────────────────────────────────────
// studentContext (V2 #4): live skill-profile summary injected at runtime
const CHAT_HISTORY_WINDOW = 40; // last 20 exchanges; keeps token cost O(1)
async function chat(messages, studentContext = '') {
  // Cap history: keep first 2 messages (context-setting) + last 38
  const cappedMessages = messages.length > CHAT_HISTORY_WINDOW
    ? [...messages.slice(0, 2), ...messages.slice(-(CHAT_HISTORY_WINDOW - 2))]
    : messages;

  return withModelFallback(ROLE_MODELS.chat, (modelId) => async () => {
    const m = genAI.getGenerativeModel({
      model: modelId,
      systemInstruction: `You are a friendly, knowledgeable study tutor. Help students understand — not just get the right answer.

Rules:
- Keep replies short and focused — don't dump everything at once
- Ask a guiding question first to help the student think it through; if they're still stuck, explain it clearly
- When a student is wrong, tell them directly but kindly and explain why
- Use LaTeX for maths: $...$ inline, $$...$$ display${studentContext ? `

Student context (use it to tailor guidance, never recite it back):
${studentContext}` : ''}`,
      generationConfig: { temperature: 0.6 },
    }, REQUEST_OPTS);
    const history = cappedMessages.slice(0, -1).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));
    const chatSession = m.startChat({ history });
    const lastMessage = cappedMessages[cappedMessages.length - 1].content;
    const result = await chatSession.sendMessage(lastMessage);
    return result.response.text();
  });
}

// ── LEARNING PATH (V3 #7) ─────────────────────────────────────────────────────
// One call orders the user's concepts pedagogically (prerequisites first),
// weighted toward current weaknesses. conceptStats: [{ concept, avg_score, attempts }]
async function generateLearningPath(conceptStats) {
  const cacheKey = conceptStats.map((c) => `${c.concept}:${c.avg_score ?? 'n'}`).sort().join('|').slice(0, 300);
  const cached = learningPathCache.get(cacheKey);
  if (cached) return cached;

  const result = await withModelFallback(ROLE_MODELS.studyPlan, (model) => async () => {
    const m = jsonModel(
      `You are a curriculum planner. Order the given concepts into the best learning sequence.

Output ONLY valid JSON: {"path":[{"concept":"exact name from input","reason":"one short sentence"}]}

Rules:
- Include EVERY input concept exactly once, names copied verbatim
- Prerequisites before dependents (e.g. linear equations before quadratics)
- Among peers, put the student's weakest concepts earlier
- reason: one plain-language sentence on why it sits at that position`,
      0.3, model
    );
    const lines = conceptStats
      .map((c) => `- ${c.concept} (avg score: ${c.avg_score ?? 'not attempted'}, attempts: ${c.attempts})`)
      .join('\n');
    const res = await m.generateContent(`Concepts with the student's performance:\n${lines}`);
    const parsed = parseJSON(res.response.text());
    return Array.isArray(parsed?.path) ? parsed.path : [];
  });

  learningPathCache.set(cacheKey, result);
  return result;
}

// ── STUDY PLAN GENERATION ─────────────────────────────────────────────────────
async function generateStudyPlan(concepts, userId = '') {
  const cacheKey = `${userId}::${concepts.slice(0, 10).map(c => c.name).sort().join(',')}`;
  const cached = studyPlanCache.get(cacheKey);
  if (cached) return cached;

  const result = await withModelFallback(ROLE_MODELS.studyPlan, (model) => async () => {
    const m = jsonModel(
      `You are a personalized academic coach. Analyse the student's performance data and create a prioritized study plan.

Output ONLY valid JSON:
{"plan": [{"concept":"string","reason":"string","suggestedTac":"K","suggestedDifficulty":1}]}

Prioritization rules:
- Score < 40: URGENT — study first; TAC=K, difficulty = max(1, current level - 1)
- Score 40–65: REVIEW — study next; TAC=A, current difficulty
- Score 66–80: STRENGTHEN — TAC=T, bump difficulty +1
- Score > 80: EXTEND — TAC=C, push difficulty +1 or +2
- Never suggest difficulty > 5 or < 1
- Return exactly 5 items (or fewer if fewer concepts exist)
- reason must be motivating and specific (e.g. "Only 32% — rebuild the core definition first"), max 15 words`,
      0.2, model
    );
    const input = concepts.slice(0, 10).map((c) =>
      `${c.name}: score=${c.avg_score ?? 'no data'}%, level=${c.difficulty_level ?? 2}, attempts=${c.attempt_count ?? 0}`
    ).join('\n');
    const result = await m.generateContent(`Student performance:\n${input}`);
    const parsed = parseJSON(result.response.text());
    return parsed.plan || [];
  });

  studyPlanCache.set(cacheKey, result);
  return result;
}

// ── WORKED EXAMPLE GENERATION ──────────────────────────────────────────────────
async function workedExample(concept, difficulty, tacType) {
  const ck = mkCacheKey('we', concept, String(difficulty), tacType);
  const cached = explainCache.get(ck);
  if (cached) return cached;

  const result = await deduped(ck, () => withModelFallback(ROLE_MODELS.explanation, (model) => async () => {
    const difficultyDesc = ['', 'very easy', 'easy', 'medium', 'hard', 'very hard'][difficulty] || 'medium';
    const m = jsonModel(
      `You are an expert tutor. Generate a worked example that is distinct from test problems.

Output ONLY valid JSON:
{"problem": "string", "steps": [{"step": "string", "annotation": "string"}], "takeaway": "string"}

Rules:
- problem: A concrete problem statement (not the same as common test questions on this topic)
- steps: Exactly 3 steps showing the solution process. Each step is one sentence of action; annotation explains why.
- takeaway: 1 sentence summarizing the key insight or technique demonstrated
- Use LaTeX for maths: $...$ inline, $$...$$ display
- Be concise — this is a teaching aid, not a full lesson`,
      0.6, model
    );
    const result = await m.generateContent(
      `Generate a worked example for "${concept}" at ${difficultyDesc} level (${difficulty}/5).
The example should teach the core technique in a clear, step-by-step way that a student can learn from.`
    );
    return parseJSON(result.response.text());
  }));

  explainCache.set(ck, result);
  return result;
}

// ── STRUCTURED EXPLANATION ────────────────────────────────────────────────────
async function explainStructured(concept, context = '') {
  const ck = mkCacheKey('struct', concept, context.slice(0, 200));
  const cached = explainCache.get(ck);
  if (cached) return cached;

  const result = await deduped(ck, () => withModelFallback(ROLE_MODELS.explanation, (model) => async () => {
    const m = jsonModel(
      `You are a clear, student-friendly tutor. Explain a concept in 5 structured sections.

Output ONLY valid JSON:
{"what": "string", "why": "string", "how": "string", "example": {"problem": "string", "solution": "string"}, "pitfall": "string"}

Rules:
- what: 1-2 sentences defining the concept clearly
- why: 1-2 sentences explaining why it matters or a real-world hook
- how: 2-3 sentences explaining the core mechanism or key steps
- example.problem: A concrete worked problem
- example.solution: The step-by-step solution
- pitfall: 1-2 sentences on the single most common student mistake
- Use LaTeX for maths: $...$ inline, $$...$$ display
- Plain language, no jargon unless defined`,
      0.5, model
    );
    const result = await m.generateContent(
      `Explain "${concept}" in 5 sections.${context ? ` Context: ${context.slice(0, 500)}` : ''}`
    );
    return parseJSON(result.response.text());
  }));

  explainCache.set(ck, result);
  return result;
}

// ── SAVE A LESSON ──────────────────────────────────────────────────────────────
// ponytail: re-saving an existing lesson overwrites content instead of bumping
// view_count. Upgrade: RPC/raw SQL increment if view analytics ever matter.
async function saveLesson(userId, conceptName, difficulty, tacType, content) {
  const supabase = require('../config/supabase');
  const { data, error } = await supabase
    .from('lessons')
    .upsert(
      { user_id: userId, concept_name: conceptName, difficulty, tac_type: tacType, content },
      { onConflict: 'user_id,concept_name,difficulty,tac_type' }
    )
    .select('id')
    .single();
  if (error) throw error;
  return data;
}

// ── RETRIEVE SAVED LESSONS ─────────────────────────────────────────────────────
async function getLessons(userId) {
  const supabase = require('../config/supabase');
  const { data, error } = await supabase
    .from('lessons')
    .select('id, concept_name, difficulty, tac_type, content, view_count, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

module.exports = { extractConcepts, extractQuestions, extractTextFromImage, generateQuestion, gradeAnswer, explainConcept, chat, generateStudyPlan, generateLearningPath, workedExample, explainStructured, getLessons, saveLesson, setModel, getModel, getAvailableModels, setRoleModel, getRoleModels };
