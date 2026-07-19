# InterviewAce AI — Architecture

## System architecture

```mermaid
flowchart LR
    subgraph Client["React + Vite (Vercel)"]
        UI[Pages / Components]
        RQ[React Query cache]
        SB_JS[supabase-js<br/>Auth + Storage]
        SpeechAPI[Web Speech API<br/>Recognition + Synthesis]
    end

    subgraph Backend["Express API (Render / Railway)"]
        MW[helmet · cors · rate-limit]
        AUTH[Auth middleware<br/>verifies Supabase JWT]
        ROUTES[/resume /questions<br/>/interview /reports<br/>/dashboard /progress/]
        SERVICES[resumeParser.js<br/>geminiService.js]
    end

    subgraph Supabase["Supabase"]
        PG[(PostgreSQL<br/>+ Row Level Security)]
        STORAGE[(Storage bucket<br/>'resumes')]
        SBAUTH[Supabase Auth]
    end

    GEMINI[[Gemini API]]

    UI --> RQ --> Backend
    UI --> SB_JS --> SBAUTH
    UI --> SpeechAPI
    Client -- "Authorization: Bearer <jwt>" --> MW --> AUTH --> ROUTES --> SERVICES
    AUTH -. verifies via .-> SBAUTH
    ROUTES --> PG
    ROUTES --> STORAGE
    SERVICES --> GEMINI
```

## Request flow: resume upload → analysis → questions

```mermaid
sequenceDiagram
    participant U as User (browser)
    participant F as Frontend (React)
    participant B as Backend (Express)
    participant S as Supabase (DB + Storage)
    participant G as Gemini API

    U->>F: Drop resume file
    F->>B: POST /api/resume/upload (multipart, JWT)
    B->>S: Upload file to 'resumes' bucket
    B->>B: Extract text (pdf-parse / mammoth)
    B->>S: Insert row into resumes
    B->>G: analyzeResume(text)
    G-->>B: structured JSON analysis
    B->>S: Insert row into resume_analysis
    B-->>F: { resume, analysis }
    F->>B: POST /api/questions/generate { resumeId }
    B->>G: generateInterviewQuestions(analysis, text)
    G-->>B: JSON array of questions + resources
    B->>S: Insert questions + resources
    B-->>F: questions[]
```

## Request flow: mock interview → evaluation → final report

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant Speech as Web Speech API
    participant B as Backend
    participant G as Gemini API
    participant S as Supabase

    U->>F: Start mock interview
    F->>B: POST /api/interview/start
    B->>S: Insert mock_interviews row
    loop each question
        F->>Speech: speak(question)
        U->>Speech: speaks answer
        Speech-->>F: live transcript
        F->>B: POST /interview/:id/answer { transcript }
        B->>S: Insert interview_answers row
        B->>G: evaluateAnswer(question, transcript)
        G-->>B: scores + grammar mistakes + tips
        B->>S: Insert evaluations row
        B-->>F: evaluation (shown immediately)
    end
    U->>F: Finish interview
    F->>B: POST /interview/:id/end
    B->>S: Fetch all answers + evaluations
    B->>G: generateFinalReport(sessionQA)
    G-->>B: final report JSON
    B->>S: Insert reports + user_progress + badges
    B-->>F: report
    F->>U: Redirect to /report/:id
```

## Database entity-relationship diagram

```mermaid
erDiagram
    PROFILES ||--o{ RESUMES : owns
    PROFILES ||--o{ MOCK_INTERVIEWS : owns
    PROFILES ||--o{ REPORTS : owns
    PROFILES ||--o{ BADGES : earns
    PROFILES ||--o{ ACTIVITY_LOGS : logs

    RESUMES ||--|| RESUME_ANALYSIS : analyzed_into
    RESUMES ||--o{ QUESTIONS : generates
    QUESTIONS ||--o{ RESOURCES : links_to

    MOCK_INTERVIEWS ||--o{ INTERVIEW_ANSWERS : contains
    INTERVIEW_ANSWERS ||--|| EVALUATIONS : scored_by
    MOCK_INTERVIEWS ||--|| REPORTS : summarized_by
    REPORTS ||--o{ USER_PROGRESS : rolls_up_into

    PROFILES {
        uuid id PK
        text full_name
        int streak_count
    }
    RESUMES {
        uuid id PK
        uuid user_id FK
        text file_name
        text storage_path
        text raw_text
        text status
    }
    RESUME_ANALYSIS {
        uuid id PK
        uuid resume_id FK
        jsonb skills
        jsonb projects
        int readiness_score
        int resume_score
    }
    QUESTIONS {
        uuid id PK
        uuid resume_id FK
        text question
        text category
        text difficulty
        text frequency
        text detailed_answer
    }
    RESOURCES {
        uuid id PK
        uuid question_id FK
        text title
        text url
    }
    MOCK_INTERVIEWS {
        uuid id PK
        uuid user_id FK
        text mode
        text avatar
        text status
    }
    INTERVIEW_ANSWERS {
        uuid id PK
        uuid session_id FK
        text question_text
        text transcript
    }
    EVALUATIONS {
        uuid id PK
        uuid answer_id FK
        int accuracy_score
        int grammar_score
        int overall_score
    }
    REPORTS {
        uuid id PK
        uuid session_id FK
        int overall_score
        jsonb improvement_plan
    }
    USER_PROGRESS {
        uuid id PK
        uuid user_id FK
        int overall_score
    }
    BADGES {
        uuid id PK
        uuid user_id FK
        text name
    }
    ACTIVITY_LOGS {
        uuid id PK
        uuid user_id FK
        text action
    }
```

## Why these choices

- **RLS over app-level checks**: every table enforces `auth.uid() = user_id` (or via a join) at
  the database layer, so even a bug in the Express routes can't leak one user's resume or
  transcript to another user.
- **Service-role key stays server-side only**: the frontend only ever holds the public anon key;
  all privileged writes go through the Express API using the service-role key, which is never
  shipped to the browser.
- **Gemini calls are isolated in `services/geminiService.js`**: prompts are versioned in one file,
  responses are strictly JSON (`responseMimeType: 'application/json'`) and defensively parsed, so a
  malformed model response degrades to a clear error rather than corrupting the database.
- **Denormalized `question_text` on `interview_answers`**: mock interviews can include generic
  fallback questions that don't exist in the `questions` table, and a transcript should still make
  sense even if the original question row is later edited or deleted.
