# Gemini Migration Plan — AI Study Coach

Migrate the backend from OpenAI to Google Gemini API.
**No frontend changes needed.** All AI calls are backend-only.

---

## Overview of Changes

| File | Action | What changes |
|---|---|---|
| `backend/package.json` | Edit | Remove `openai`, add `@google/generative-ai` |
| `backend/src/config/openai.js` | Replace entirely | New Gemini client module |
| `backend/src/services/aiService.js` | Replace entirely | All 5 functions rewritten for Gemini SDK |
| `backend/src/server.js` | Edit 1 line | Remove OpenAI env alias, add GEMINI_API_KEY alias |
| `.env.example` | Edit | Replace `OPENAI_KEY` with `GEMINI_API_KEY` |
| `.env` (user's file) | User edits manually | Add `GEMINI_API_KEY=` line |

---

## Critical Gemini SDK Differences (read before touching code)

### 1. Package name
```
npm uninstall openai
npm install @google/generative-ai
```

### 2. Import
```js
// OLD
const OpenAI = require('openai');
const openai = new OpenAI({ apiKey: process.env.OPENAI_KEY });

// NEW
const { GoogleGenerativeAI } = require('@google/generative-ai');
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
```

### 3. Model names to use
- Text tasks: `gemini-2.0-flash` (fast, free tier, very capable)
- Vision tasks: `gemini-2.0-flash` (same model — it is multimodal)
- Do NOT use `gemini-pro-vision` (deprecated)

### 4. Text generation (non-chat)
```js
const model = genAI.getGenerativeModel({
  model: 'gemini-2.0-flash',
  systemInstruction: 'You are a helpful assistant.',  // system prompt goes HERE
});
const result = await model.generateContent({
  contents: [{ role: 'user', parts: [{ text: 'Your prompt here' }] }],
  generationConfig: { temperature: 0.3 },
});
const text = result.response.text();
```

### 5. JSON mode (replaces OpenAI's `response_format: { type: 'json_object' }`)
```js
generationConfig: {
  temperature: 0.3,
  responseMimeType: 'application/json',   // <-- this is the key
}
```
The response text will be valid JSON — parse with `JSON.parse(result.response.text())`.

### 6. Vision / image input
```js
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
const result = await model.generateContent([
  'Extract all text from this image.',
  { inlineData: { data: base64String, mimeType: 'image/jpeg' } },
]);
const text = result.response.text();
```
`base64String` is the raw base64 — do NOT include the `data:image/jpeg;base64,` prefix.

### 7. Chat (multi-turn)
```js
// Convert OpenAI message format { role, content } to Gemini format
// OpenAI 'assistant' role → Gemini 'model' role
const history = messages.slice(0, -1).map((m) => ({
  role: m.role === 'assistant' ? 'model' : 'user',
  parts: [{ text: m.content }],
}));

const chat = model.startChat({ history });
const lastMessage = messages[messages.length - 1].content;
const result = await chat.sendMessage(lastMessage);
const reply = result.response.text();
```

---

## Step-by-Step Instructions

### STEP 1 — Edit `backend/package.json`

Remove the `"openai"` line and add `"@google/generative-ai"`:

```json
{
  "name": "ai-study-coach-backend",
  "version": "1.0.0",
  "description": "Backend for AI Study Coach",
  "main": "src/server.js",
  "scripts": {
    "dev": "nodemon src/server.js",
    "start": "node src/server.js"
  },
  "dependencies": {
    "@google/generative-ai": "^0.21.0",
    "@supabase/supabase-js": "^2.39.0",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.18.2",
    "jsonwebtoken": "^9.0.2",
    "multer": "^1.4.5-lts.1",
    "pdf-parse": "^1.1.1"
  },
  "devDependencies": {
    "nodemon": "^3.1.0"
  }
}
```

---

### STEP 2 — Overwrite `backend/src/config/openai.js`

Keep the same filename (so aiService.js require path doesn't change) but replace all contents:

```js
// Gemini client — keeps filename for backwards compatibility
const { GoogleGenerativeAI } = require('@google/generative-ai');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

module.exports = genAI;
```

---

### STEP 3 — Overwrite `backend/src/services/aiService.js`

Replace the entire file with:

```js
const genAI = require('../config/openai');

// ── Helper: parse JSON safely from Gemini response ────────────────────────────
function parseJSON(text) {
  // Gemini sometimes wraps JSON in ```json ... ``` even in JSON mode
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  return JSON.parse(cleaned);
}

// ── Helper: get a text-only model ─────────────────────────────────────────────
function textModel(systemInstruction, temperature = 0.4) {
  return genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction,
    generationConfig: { temperature },
  });
}

// ── Helper: get a JSON-mode model ─────────────────────────────────────────────
function jsonModel(systemInstruction, temperature = 0.3) {
  return genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction,
    generationConfig: { temperature, responseMimeType: 'application/json' },
  });
}

// ── CONCEPT EXTRACTION ────────────────────────────────────────────────────────
// Input:  raw text from a document
// Output: [ { name: string, difficulty: 1-5 }, ... ]
async function extractConcepts(text) {
  const truncated = text.slice(0, 12000);

  const model = jsonModel(
    `You are an educational content analyser. Extract the key concepts from study material.
Return ONLY valid JSON in this exact shape: {"concepts": [{"name": "string", "difficulty": 1}]}
Difficulty: 1=introductory, 3=intermediate, 5=advanced.
Extract 4–12 concepts maximum. Focus on testable knowledge, not headings or metadata.`,
    0.3
  );

  const result = await model.generateContent(
    `Study material:\n\n${truncated}`
  );

  const parsed = parseJSON(result.response.text());
  return parsed.concepts || [];
}

// ── IMAGE → TEXT ──────────────────────────────────────────────────────────────
// Input:  base64 image string + mimeType (image/png | image/jpeg | image/webp)
// Output: extracted text string
async function extractTextFromImage(base64, mimeType) {
  // Vision requires no systemInstruction on the model level; pass it inline
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const result = await model.generateContent([
    'This is a student study document or worksheet. Extract ALL text and mathematical notation exactly as written. Preserve equations and structure. Return only the extracted content, no commentary.',
    { inlineData: { data: base64, mimeType } },
  ]);

  return result.response.text();
}

// ── QUESTION GENERATION ───────────────────────────────────────────────────────
// Input:  concept (string), difficulty (1-5), tacType (K|A|T|C), context (optional text)
// Output: { text, answer, explanation, hint }
async function generateQuestion(concept, difficulty, tacType, context = '') {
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
}

// ── ANSWER GRADING ────────────────────────────────────────────────────────────
// Input:  questionText, correctAnswer, studentAnswer
// Output: { score: 0-100, correct: bool, feedback: string, hint: string }
async function gradeAnswer(questionText, correctAnswer, studentAnswer) {
  const model = jsonModel(
    `You are a strict but fair academic grader. Grade student answers and return JSON.
JSON shape: {"score": 0, "correct": false, "feedback": "detailed feedback explaining what was right and wrong", "hint": "one specific hint for improvement"}
Score guide: 90-100=excellent, 70-89=good, 50-69=partial, 0-49=incorrect.
correct=true only if score >= 70.`,
    0.2
  );

  const result = await model.generateContent(
    `Question: ${questionText}

Correct answer: ${correctAnswer}

Student's answer: ${studentAnswer}

Grade this response.`
  );

  const parsed = parseJSON(result.response.text());
  return {
    score: Math.max(0, Math.min(100, Math.round(parsed.score))),
    correct: Boolean(parsed.correct),
    feedback: parsed.feedback,
    hint: parsed.hint,
  };
}

// ── CONCEPT EXPLANATION ───────────────────────────────────────────────────────
async function explainConcept(concept, context = '') {
  const model = textModel(
    'You are a patient, brilliant tutor. Explain concepts clearly with examples. Use plain language. Include a real-world analogy.',
    0.5
  );

  const result = await model.generateContent(
    `Explain "${concept}" thoroughly.${context ? ` Context: ${context.slice(0, 1000)}` : ''}`
  );

  return result.response.text();
}

// ── AI TUTOR CHAT ─────────────────────────────────────────────────────────────
// Input:  messages array in OpenAI format [ { role: 'user'|'assistant', content: '...' } ]
// Output: reply string
async function chat(messages) {
  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
    systemInstruction: 'You are an encouraging, knowledgeable study tutor. Help students understand concepts without giving away exam answers directly. Ask guiding questions when appropriate.',
    generationConfig: { temperature: 0.6 },
  });

  // Gemini chat uses 'model' not 'assistant' for the AI role
  // Build history from all messages except the last one
  const history = messages.slice(0, -1).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const chatSession = model.startChat({ history });
  const lastMessage = messages[messages.length - 1].content;
  const result = await chatSession.sendMessage(lastMessage);

  return result.response.text();
}

module.exports = { extractConcepts, extractTextFromImage, generateQuestion, gradeAnswer, explainConcept, chat };
```

---

### STEP 4 — Edit `backend/src/server.js`

Find this line:
```js
if (!e.OPENAI_KEY && e['OPENAI_API' + '_KEY']) e.OPENAI_KEY = e['OPENAI_API' + '_KEY'];
```

Replace it with:
```js
if (!e.GEMINI_API_KEY && e.GEMINI_KEY) e.GEMINI_API_KEY = e.GEMINI_KEY;
```

The full updated server.js should be:
```js
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

// Normalise env var names — support both naming conventions
const e = process.env;
if (!e.GEMINI_API_KEY && e.GEMINI_KEY) e.GEMINI_API_KEY = e.GEMINI_KEY;
if (!e.SUPABASE_SERVICE_KEY && e.SUPABASE_ANON_KEY) e.SUPABASE_SERVICE_KEY = e.SUPABASE_ANON_KEY;

const app = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`\n🚀  AI Study Coach API`);
  console.log(`   http://localhost:${PORT}\n`);
});
```

---

### STEP 5 — Overwrite `.env.example`

```
# Copy this file to .env and fill in your values

# From: https://aistudio.google.com/app/apikey (free)
GEMINI_API_KEY=

# Run: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=

# From: Supabase Dashboard > Settings > API > URL
SUPABASE_URL=

# From: Supabase Dashboard > Settings > API > anon/public key
SUPABASE_ANON_KEY=

PORT=5000
```

---

### STEP 6 — User edits `.env`

The user must manually open `.env` and:
1. **Remove** the line `OPENAI_KEY=...`
2. **Add** a new line: `GEMINI_API_KEY=<their key from aistudio.google.com>`

Get a free key at: `https://aistudio.google.com/app/apikey`

---

### STEP 7 — Run npm install

```bash
cd backend
npm install
```

This installs `@google/generative-ai` and removes `openai` from node_modules.

---

### STEP 8 — Restart the backend

```bash
npm run dev
```

If you see `AI Study Coach API` in the terminal with no crash, the migration worked.

---

## Common Errors & Fixes

| Error | Cause | Fix |
|---|---|---|
| `Cannot find module '@google/generative-ai'` | npm install not run | Run `npm install` in `/backend` |
| `API_KEY_INVALID` | Key is wrong or not loaded | Check `.env` has `GEMINI_API_KEY=AIza...` |
| `SyntaxError: Unexpected token` in parseJSON | Gemini returned markdown-wrapped JSON | The `parseJSON` helper handles this; if still failing, log `result.response.text()` to inspect |
| `RESOURCE_EXHAUSTED` | Free tier rate limit | Wait 1 minute; free tier is 15 req/min for gemini-2.0-flash |
| `Cannot read property 'text' of undefined` | Empty Gemini response | Add `console.log(result)` to inspect the full response object |

---

## What Does NOT Change

- All Express routes, controllers, middleware
- All Supabase queries and services
- All frontend code (React, Vite, Tailwind)
- Auth system (JWT, bcrypt)
- Document upload & PDF parsing
- Database schema

The only thing that changes is how the backend calls the AI. Everything else is identical.
