# AI Efficiency & Rate Limiting Plan

## Audit findings

Every Gemini call path, current state, and problem:

| Path | Rate limit | Cache | Issues |
|------|-----------|-------|--------|
| `/questions/generate` | 15/min shared | None | Context fetch is JS text-scan across all docs |
| `/questions/submit` (MCQ) | 30/min | — | Already local, no Gemini call — good |
| `/questions/submit` (open) | 30/min | None | No issues |
| `/questions/diagnostic` | 5/min | None | 4 calls run sequentially with 250ms gap |
| `/ai/explain` | 15/min shared | 24h TTL | Cache key uses `context.slice(0,50)` — can collide |
| `/ai/explain-structured` | 15/min shared | 24h TTL | Same cache-key issue |
| `/ai/worked-example` | 15/min shared | **NONE** | Identical inputs regenerate every time |
| `/ai/chat` | 20/min | — | Full history sent; token cost grows with length |
| `/ai/study-plan` | 15/min shared | 10min TTL | OK |
| RAG embed (upload) | None | — | Uses only GEMINI_API_KEY, no key rotation, no retry |
| RAG embed (search) | None | — | Same |

### Shared-bucket problem
`aiLimiter` (15/min) is shared across `/explain`, `/explain-structured`, `/worked-example`, and `/study-plan` within `aiRoutes.js` — one limiter instance, all four endpoints decrement the same counter. A user who spams worked examples eats the explain budget.

### Global cap missing
A user who simultaneously hammers every endpoint can fire 15+15+20+30+5 = 85 AI calls/min. There is no cross-endpoint safety backstop.

---

## Fixes — ordered by impact

### E1 — Cache `workedExample` (24h, same store as explain)

**File:** `backend/src/services/aiService.js`

`workedExample` is the most redundant call: same concept + difficulty + tac always produces equivalent output, and it's called every time a student clicks "Show worked example." Add a cache key `we_${concept}::${difficulty}::${tac}` with 24h TTL.

```js
// at top of workedExample():
const cacheKey = `we_${concept}::${difficulty}::${tacType}`;
const cached = explainCache.get(cacheKey);
if (cached) return cached;
// ... existing withModelFallback call ...
explainCache.set(cacheKey, result);
return result;
```

Expected: eliminates ~70% of worked-example Gemini calls once the cache warms.

---

### E2 — Truncate chat history (cap at 20 exchanges)

**File:** `backend/src/services/aiService.js` — `chat()`

Sending the full unbounded history to Gemini means token cost grows linearly with conversation length. Cap to the last 40 messages (20 user/assistant pairs), keeping the first 2 for initial context:

```js
const HISTORY_WINDOW = 40;
const cappedMessages = messages.length > HISTORY_WINDOW
  ? [...messages.slice(0, 2), ...messages.slice(-HISTORY_WINDOW + 2)]
  : messages;
```

Expected: token cost plateaus after 20 exchanges instead of growing indefinitely.

---

### E3 — In-flight deduplication for explain/explain-structured

**File:** `backend/src/services/aiService.js`

If a user double-clicks "Mini-Lesson" before the first response returns, two identical Gemini calls run. Add a shared pending-promise map:

```js
const _inflight = new Map();

async function deduped(key, fn) {
  if (_inflight.has(key)) return _inflight.get(key);
  const p = fn().finally(() => _inflight.delete(key));
  _inflight.set(key, p);
  return p;
}
```

Wrap `explainConcept`, `explainStructured`, and `workedExample` (after cache miss) with `deduped(cacheKey, () => withModelFallback(...))`.

Expected: zero duplicate concurrent calls for the same concept.

---

### E4 — Parallelize diagnostic (4 independent questions)

**File:** `backend/src/services/questionService.js` — `getDiagnostic()`

The 4 diagnostic questions are fully independent but run sequentially with a 250ms artificial delay. Replace with `Promise.all` and a 50ms stagger so all 4 requests fire near-simultaneously:

```js
const questions = await Promise.all(
  diagnosticPlan.map(({ difficulty, tacType }, i) => {
    const concept = conceptNames[i % conceptNames.length];
    return new Promise(resolve => setTimeout(resolve, i * 50))
      .then(() => generate(concept, difficulty, tacType, userId, 'short_answer'));
  })
);
```

Expected: diagnostic completes in ~2-3s instead of ~4-5s.

---

### E5 — Fix RAG embed key rotation + add retry

**File:** `backend/src/services/ragService.js`

`embed()` hardcodes `process.env.GEMINI_API_KEY`. When that key exhausts quota, all embedding fails. Switch to pulling the current active key from `keyManager`, and wrap with a simple 2-attempt retry:

```js
const { keyManager } = require('../config/gemini');

async function embed(text) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const key = keyManager.current.apiKey || process.env.GEMINI_API_KEY;
    const res = await fetch(`...?key=${key}`, { ... });
    if (res.ok) return (await res.json()).embedding.values;
    const body = await res.text();
    if ((res.status === 429 || res.status === 503) && attempt === 0) {
      keyManager.rotate();
      await new Promise(r => setTimeout(r, 500));
      continue;
    }
    throw new Error(`embedding failed: ${res.status} ${body.slice(0, 200)}`);
  }
}
```

Expected: embed survives key quota exhaustion and transient 503s.

---

### E6 — Replace custom-topic JS text scan with RAG search

**File:** `backend/src/services/questionService.js` — `generate()`

The custom-topic path (no `conceptRow.document_id`) fetches ALL user docs into Node.js memory and does a JavaScript keyword scan. This is O(n×m) and grows with document volume. Post-migration, replace with the semantic search already in `ragService`:

```js
// Post-009 migration path (guard with a try/catch fallback)
const { search } = require('./ragService');
const chunks = await search(userId, conceptName, 3);
context = chunks.map(c => c.content).join('\n').slice(0, 2000);
```

The fallback (if search returns empty) keeps the existing keyword scan. Both paths set `context`.

---

### R1 — Per-endpoint rate limiters (break the shared bucket)

**File:** `backend/src/routes/aiRoutes.js`

Replace the single shared `aiLimiter` with per-endpoint limits sized to call cost:

| Endpoint | New limit | Reason |
|----------|-----------|--------|
| `/explain` | 15/min | Cached 24h; most calls won't hit Gemini |
| `/explain-structured` | 15/min | Same |
| `/worked-example` | 8/min | Expensive: large JSON, no history benefit |
| `/study-plan` | 5/min | Cached 10min; 5/min is plenty |
| `/chat` | 20/min | Existing — keep |
| `/questions/generate` | 15/min | Existing — keep |
| `/questions/submit` | 30/min | Existing — keep |
| `/questions/diagnostic` | 5/min | Existing — keep |

---

### R2 — Global per-user AI cap (safety backstop)

**File:** `backend/src/app.js` (or a new `backend/src/middleware/globalAiLimiter.js`)

Add one limiter applied to all `/api/ai/*` and `/api/questions/*` combined — a per-user ceiling of 60 calls/min across everything:

```js
const globalAiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  keyGenerator: (req) => req.user?.id || req.ip,
  message: { error: 'AI request limit reached for this minute — please wait.' },
  standardHeaders: true,
  legacyHeaders: false,
});
// Apply before individual routers in app.js:
app.use('/api/questions', globalAiLimiter);
app.use('/api/ai', globalAiLimiter);
```

---

### R3 — Harden explain cache key

**File:** `backend/src/services/aiService.js`

Current key `${concept}::${context.slice(0, 50)}` can collide when two different contexts share the same 50-char prefix. Replace with a lightweight hash:

```js
const crypto = require('crypto');
function cacheKey(parts) {
  return crypto.createHash('sha1').update(parts.join(':::')).digest('hex').slice(0, 16);
}
// explainConcept:
const key = cacheKey([grounded ? 'g' : '', concept, grounded ? sources[0] : context.slice(0, 200)]);
// explainStructured:
const key = cacheKey(['struct', concept, context.slice(0, 200)]);
```

---

## Implementation order

1. **E1** (cache workedExample) — 5 lines, immediate 70% call reduction
2. **R1 + R2** (per-endpoint limiters + global cap) — pure rate-limit changes, no logic risk
3. **E2** (chat history truncation) — tokens saved from first deployment
4. **E3** (in-flight dedup) — prevents race-condition duplicate calls
5. **R3** (cache key hash) — correctness fix, low risk
6. **E4** (parallel diagnostic) — UX win (faster diagnostic), low risk
7. **E5** (RAG embed rotation + retry) — embed reliability, needs `keyManager.apiKey` check
8. **E6** (RAG semantic context) — post-migration only, guarded behind try/catch

## No-scope items (deferred)

- Redis-backed cache (survive restarts, multi-process) — not worth it until horizontal scaling
- Streaming chat responses — requires frontend SSE plumbing, separate scope
- Token counting / budget tracking — useful telemetry but no fix needed now
- Response compression for embed vectors — pgvector stores float4; compression is DB-side
