# InterviewAce AI

**Practice. Improve. Crack your dream interview.**

AI-powered interview preparation: upload a resume, get tailored interview questions with detailed
answers and trusted learning links, then practice out loud in a voice-based mock interview that
scores your grammar, fluency, and answer accuracy — and tells you exactly what to fix.

```
interview-prep-ai/
├── backend/            Express API (auth, resume parsing, Gemini integration)
├── frontend/            React + Vite SPA
├── supabase/schema.sql  Full Postgres schema + RLS policies + storage bucket
└── docs/                Architecture diagrams (Mermaid) + API reference
```

## Tech stack

| Layer          | Choice                                                              |
|----------------|----------------------------------------------------------------------|
| Frontend       | React, Vite, React Router, Tailwind CSS, ShadCN-style primitives (Radix + cva), Framer Motion, React Query, Axios |
| Backend        | Node.js, Express.js                                                 |
| Database       | Supabase (PostgreSQL) with Row Level Security                       |
| Auth           | Supabase Auth                                                       |
| AI             | Google Gemini API                                                    |
| Speech         | Browser Web Speech API (SpeechRecognition + SpeechSynthesis)        |
| Storage        | Supabase Storage                                                     |
| Deployment     | Frontend → Vercel · Backend → Render/Railway · DB → Supabase          |

---

## 1. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Go to **SQL Editor → New query**, paste the contents of `supabase/schema.sql`, and run it. This
   creates every table, Row Level Security policy, the `resumes` storage bucket, and its policies.
3. Go to **Project Settings → API** and copy:
   - `Project URL` → used as `SUPABASE_URL` (backend) / `VITE_SUPABASE_URL` (frontend)
   - `anon public` key → `VITE_SUPABASE_ANON_KEY` (frontend only)
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (**backend only** — never expose this to the browser)
   - `JWT Secret` → `SUPABASE_JWT_SECRET` (kept for reference; verification actually happens via
     `supabaseAdmin.auth.getUser()`, which needs no manual JWT decoding)
4. (Optional) Under **Authentication → Email Templates**, customize the verification and
   password-reset emails. Email verification is on by default for new Supabase projects.

## 2. Gemini setup

1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey) and create an API key.
2. Set `GEMINI_API_KEY` in `backend/.env`. The default model is `gemini-1.5-flash` (fast, cheap,
   good enough for structured JSON generation); swap `GEMINI_MODEL` for `gemini-1.5-pro` if you
   want higher-quality question generation and are fine with the cost/latency tradeoff.

## 3. Local development

```bash
# Backend
cd backend
cp .env.example .env        # fill in the values from steps 1-2
npm install
npm run dev                 # http://localhost:5000

# Frontend (in a second terminal)
cd frontend
cp .env.example .env        # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_URL
npm install
npm run dev                 # http://localhost:5173
```

Sign up in the app, confirm your email via the Supabase-sent link, log in, upload a resume, and
you're off.

## 4. Deployment

### Backend → Render
1. Push this repo to GitHub.
2. In Render: **New → Blueprint**, point it at the repo — `backend/render.yaml` is picked up
   automatically. Fill in the `sync: false` environment variables in the dashboard
   (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `GEMINI_API_KEY`,
   `FRONTEND_URL`).
3. Alternatively on **Railway**: New Project → Deploy from GitHub → set the root directory to
   `backend/` → Railway detects `Procfile` automatically. Add the same environment variables.

### Frontend → Vercel
1. In Vercel: **New Project** → import the repo → set the root directory to `frontend/`.
2. Vercel auto-detects Vite via `frontend/vercel.json`. Add environment variables:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` (your Render/Railway backend URL).
3. Deploy. Then go back to your backend's `FRONTEND_URL` env var and set it to the Vercel URL, and
   redeploy the backend so CORS allows it.

### Production checklist
- [ ] `NODE_ENV=production` on the backend
- [ ] `FRONTEND_URL` on the backend matches your real Vercel domain (CORS)
- [ ] Service-role key is **only** set on the backend host, never in frontend env vars or client code
- [ ] Supabase email templates customized with your product name/domain
- [ ] Rate limits (`RATE_LIMIT_MAX`, `aiLimiter` in `middleware/rateLimiter.js`) tuned to your
      expected traffic and Gemini budget
- [ ] Storage bucket `resumes` confirmed **private** (it is, by default, in `schema.sql`)
- [ ] Run `npm test` in both `backend/` and `frontend/` in CI before deploying

---

## 5. Testing strategy

- **Backend** (`backend/tests/health.test.js`, Jest + Supertest): route-level tests for health
  checks, 404 handling, and auth-required routes returning `401` without a token. Extend with
  mocked Supabase/Gemini clients for deeper coverage of `services/`.
- **Frontend** (`frontend/tests/*.test.jsx`, Vitest + Testing Library): component-level tests,
  e.g. `Waveform.test.jsx` verifies bar count and animation state.
- Run: `npm test` in either folder.

## 6. What's scaffolded vs. built out

Fully implemented and working end to end: auth (signup/login/logout/forgot-password/reset,
protected routes), resume upload + parsing + Gemini analysis, tailored question generation with
linked resources, dashboard with live stats and charts, voice-based mock interview room (speech
recognition + synthesis + AI avatar), per-answer AI evaluation, final AI-generated report,
progress tracking with weekly/monthly rollups, and a badges/streak table wired into the schema.

Intentionally left as extension points rather than padded out with hollow code: a dedicated ATS
checker, cover-letter generator, LinkedIn review, and job-description matcher (Feature list
"bonus" items) — these are natural additions on top of `geminiService.js` (same pattern as
`analyzeResume`/`generateInterviewQuestions`) once the core product is validated with real users.
A CI pipeline config isn't included; wire `npm test` into GitHub Actions when you're ready.

## License
MIT — build on it freely.
