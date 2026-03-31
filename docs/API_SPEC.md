# API Specification

All routes prefixed with `/api`. Protected routes require `Authorization: Bearer <JWT>` header.

---

## Auth Routes

### POST /api/auth/register
Register a new user.

**Body:**
```json
{ "name": "string", "email": "string", "password": "string" }
```
**Response:** `{ token, user: { id, name, email } }`

---

### POST /api/auth/login
Login with email + password.

**Body:**
```json
{ "email": "string", "password": "string" }
```
**Response:** `{ token, user: { id, name, email } }`

---

### GET /api/auth/profile *(protected)*
Get authenticated user's profile.

**Response:** `{ id, name, email, created_at }`

---

## Document Routes *(all protected)*

### POST /api/documents/upload
Upload a study document.

**Body:** `multipart/form-data` with `file` field.
**Response:** `{ document: { id, name, status: 'pending' } }`

---

### GET /api/documents/list
List all documents for authenticated user.

**Response:** `{ documents: [ { id, name, status, conceptCount, created_at } ] }`

---

### GET /api/documents/:id/status
Poll processing status of a document.

**Response:** `{ id, status: 'pending' | 'processing' | 'done' | 'error', concepts: string[] }`

---

### DELETE /api/documents/:id
Delete a document and its concepts.

**Response:** `{ success: true }`

---

## Question Routes *(all protected)*

### POST /api/questions/generate
Generate a new question.

**Body:**
```json
{ "concept": "string", "difficulty": 1-5, "tac_type": "K|A|T|C" }
```
**Response:** `{ question: { id, text, difficulty, tac_type, concept } }`

---

### POST /api/questions/submit
Submit an answer to a question.

**Body:**
```json
{ "question_id": "uuid", "answer": "string" }
```
**Response:** `{ score, correct, feedback, hint, correct_answer, explanation }`

---

### POST /api/questions/diagnostic
Generate 4 diagnostic questions for session start.

**Body:**
```json
{ "concepts": ["string"] }
```
**Response:** `{ questions: [ ...question objects ] }`

---

## Performance Routes *(all protected)*

### GET /api/performance
Get aggregated stats for the authenticated user.

**Response:**
```json
{
  "overall": { "avg_score": 72, "total_attempts": 45 },
  "by_concept": [ { "concept": "Derivatives", "avg_score": 65, "difficulty_level": 3 } ],
  "by_tac": { "K": 80, "A": 60, "T": 55, "C": 70 }
}
```

---

### POST /api/performance/update
Record a completed attempt and update skill profile.

**Body:**
```json
{ "question_id": "uuid", "score": 75, "time_taken": 42 }
```
**Response:** `{ success: true, new_difficulty: 3 }`

---

## AI Routes *(all protected)*

### POST /api/ai/explain
Get a detailed explanation of a concept.

**Body:**
```json
{ "concept": "string", "context": "string (optional)" }
```
**Response:** `{ explanation: "string" }`

---

### POST /api/ai/chat
Send a message to the AI tutor.

**Body:**
```json
{ "messages": [ { "role": "user|assistant", "content": "string" } ] }
```
**Response:** `{ reply: "string" }`

---

## Error Response Format

All errors return:
```json
{ "error": "message", "status": 400 | 401 | 404 | 500 }
```
