# InterviewAce AI — API Reference

Base URL: `http://localhost:5000` (dev) or your deployed Render/Railway URL.

All routes except `/health` require an `Authorization: Bearer <supabase_access_token>` header.
The frontend attaches this automatically (see `frontend/src/api/axiosClient.js`); the token comes
from `supabase.auth.getSession()` after the user logs in via Supabase Auth.

---

## Health

### `GET /health`
No auth required. Returns `{ "status": "ok", "service": "interviewace-backend" }`.

---

## Resume — `/api/resume`

### `POST /api/resume/upload`
`multipart/form-data`, field name **`resume`** (PDF or DOCX, max 8MB).

Uploads the file to Supabase Storage, extracts text, runs Gemini resume analysis, and persists
both. Returns `201`:
```json
{ "resume": { "id": "...", "file_name": "...", "status": "analyzed", ... },
  "analysis": { "resume_score": 82, "readiness_score": 74, "skills": [...], ... } }
```

### `GET /api/resume`
Lists the current user's resumes (most recent first), each with its nested `resume_analysis`.

### `GET /api/resume/:id`
Single resume + analysis. `404` if not found or not owned by the caller.

---

## Questions — `/api/questions`

### `POST /api/questions/generate`
Body: `{ "resumeId": "uuid", "targetRole": "Backend Engineer" (optional), "count": 20 (optional) }`

Generates and persists interview questions (with linked `resources`) grounded in the resume's
analysis. Returns `201` with `{ "questions": [...] }`.

### `GET /api/questions/:resumeId`
Query params (all optional): `category`, `difficulty`, `frequency`.
Returns `{ "questions": [{ ...question, resources: [...] }] }`.

---

## Interview — `/api/interview`

### `POST /api/interview/start`
Body: `{ "resumeId": "uuid" (optional), "mode": "technical|hr|mixed", "avatar": "male|female" }`
Returns `201` with the new `mock_interviews` row.

### `POST /api/interview/:sessionId/answer`
Body: `{ "questionId": "uuid" (optional), "questionText": "...", "transcript": "..." }`
Scores the answer immediately via Gemini. Returns `201`:
```json
{ "answer": { ... }, "evaluation": { "accuracy_score": 78, "grammar_score": 85, ... } }
```

### `POST /api/interview/:sessionId/end`
No body. Aggregates every answer + evaluation in the session, asks Gemini for a final report,
persists it (plus `user_progress` and any newly earned `badges`), and marks the session
`completed`. Returns `201` with `{ "report": { ... } }`. Returns `400` if no answers were recorded.

### `GET /api/interview/:sessionId`
Full session with nested `interview_answers` and their `evaluations`.

---

## Reports — `/api/reports`

### `GET /api/reports`
All reports for the current user, newest first.

### `GET /api/reports/:sessionId`
Single report by its `mock_interviews` session id.

---

## Dashboard — `/api/dashboard`

### `GET /api/dashboard`
Aggregate stats for the dashboard cards and the "progress over time" chart:
```json
{
  "resume_score": 82, "readiness_score": 74, "questions_prepared": 24,
  "mock_interviews_completed": 3, "average_score": 71, "grammar_score": 76,
  "technical_score": 68, "streak_count": 4, "score_history": [ ... ]
}
```

---

## Progress — `/api/progress`

### `GET /api/progress`
Full score history plus weekly and monthly rollups:
```json
{ "history": [...], "weekly": [{ "period": "...", "average_score": 70, "sessions": 2 }], "monthly": [...] }
```

---

## Error format

Every error response is `{ "error": "human-readable message" }` with an appropriate status code
(`400` validation, `401` auth, `404` not found, `429` rate limited, `500` server/AI error).

## Rate limits

- Global: 200 requests / 15 min per IP (`RATE_LIMIT_MAX` / `RATE_LIMIT_WINDOW_MS`).
- AI-heavy routes (`/api/resume`, `/api/questions`): additionally capped at 10 requests / minute
  per IP to control Gemini API cost and abuse.
