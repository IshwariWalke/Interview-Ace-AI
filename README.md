# 🚀 InterviewAce AI

> **Practice. Improve. Crack your dream interview.**

InterviewAce AI is an AI-powered interview preparation platform that helps candidates prepare for technical interviews through personalized AI assistance. Upload your resume, receive tailored interview questions with detailed answers, practice in a voice-based mock interview, and get comprehensive feedback on your communication, technical knowledge, and overall interview readiness.

---

## ✨ Features

### 📄 AI Resume Analysis
- Upload PDF resumes
- Extracts skills, projects, education, certifications, and experience
- Generates resume score and interview readiness score
- Identifies strengths, weaknesses, and missing skills

### 🤖 Personalized Interview Questions
- AI-generated questions based on your resume
- Covers:
  - Technical
  - Coding
  - Behavioral
  - HR
  - Project-based
  - System Design
- Difficulty levels (Easy, Medium, Hard)
- Company-specific question suggestions

### 📚 Learning Resources
Each generated question includes:
- Detailed answer
- Explanation
- Interview tips
- Common mistakes
- Key concepts
- Trusted documentation links

### 🎤 Voice-Based Mock Interview
- Browser Speech Recognition
- Text-to-Speech interviewer
- Real-time spoken answer evaluation
- Interactive interview experience

### 📊 AI Performance Evaluation
Analyzes every answer for:
- Accuracy
- Grammar
- Fluency
- Confidence
- Completeness
- Relevance
- Overall interview score

### 📈 Dashboard & Progress Tracking
- Interview history
- Weekly & monthly progress
- Performance analytics
- Badges and streak tracking
- Personalized improvement plan

### 🔒 Secure Authentication
- Sign Up / Login
- Password Reset
- Protected Routes
- Supabase Authentication

---

# 🏗️ Tech Stack

| Layer | Technology |
|--------|------------|
| Frontend | React, Vite, Tailwind CSS, React Router |
| UI | Radix UI, CVA, Framer Motion |
| Backend | Node.js, Express.js |
| Database | PostgreSQL (Supabase) |
| Authentication | Supabase Auth |
| AI | Google Gemini API |
| Speech | Web Speech API |
| Storage | Supabase Storage |
| Deployment | Vercel, Render/Railway |

---

# 📁 Project Structure

```text
interview-prep-ai/
│
├── backend/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   └── package.json
│
├── supabase/
│   └── schema.sql
│
├── docs/
└── README.md
```

---

# ⚙️ Installation

## Clone the Repository

```bash
git clone https://github.com/<your-username>/interview-prep-ai.git

cd interview-prep-ai
```

---

## Backend Setup

```bash
cd backend

cp .env.example .env

npm install

npm run dev
```

Runs on:

```
http://localhost:5000
```

---

## Frontend Setup

```bash
cd frontend

cp .env.example .env

npm install

npm run dev
```

Runs on:

```
http://localhost:5173
```

---

# 🔑 Environment Variables

### Backend

```env
PORT=
NODE_ENV=

SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_JWT_SECRET=

GEMINI_API_KEY=
GEMINI_MODEL=

FRONTEND_URL=
```

### Frontend

```env
VITE_SUPABASE_URL=

VITE_SUPABASE_ANON_KEY=

VITE_API_URL=
```

---

# 🧠 AI Workflow

```text
Resume Upload
      │
      ▼
AI Resume Analysis
      │
      ▼
Personalized Interview Questions
      │
      ▼
Voice Mock Interview
      │
      ▼
AI Answer Evaluation
      │
      ▼
Final Interview Report
```

---

# 🗄️ Database

Built using **Supabase PostgreSQL** with:

- Authentication
- Row Level Security (RLS)
- Resume Storage
- Interview Sessions
- AI Reports
- Progress Tracking
- Badges & Streaks

---

# 🚀 Deployment

### Frontend
- Vercel

### Backend
- Render
- Railway

### Database
- Supabase

---

# 🧪 Testing

Backend

```bash
npm test
```

Frontend

```bash
npm test
```

---

# 🔮 Future Enhancements

- ATS Resume Checker
- Cover Letter Generator
- LinkedIn Profile Review
- Job Description Matching
- AI Career Coach
- Coding Interview Simulator
- Company-specific Interview Preparation

---

# 📜 License

This project is licensed under the **MIT License**.

---

## ⭐ If you found this project useful, consider giving it a star!
