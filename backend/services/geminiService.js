import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

// dotenv.config();
// console.log("Gemini Key:", process.env.GEMINI_API_KEY);

import path from "path";

const result = dotenv.config({ override: true });
console.log(result);
console.log("cwd:", process.cwd());
console.log("GEMINI:", process.env.GEMINI_API_KEY);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
const MODEL_NAME = process.env.GEMINI_MODEL || 'gemini-flash-latest';

/** Strips accidental ```json fences and parses the model output safely. */
function safeParseJSON(raw) {
  const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    const start = cleaned.indexOf('{');
    const startArr = cleaned.indexOf('[');
    const first = start === -1 ? startArr : startArr === -1 ? start : Math.min(start, startArr);
    const last = Math.max(cleaned.lastIndexOf('}'), cleaned.lastIndexOf(']'));
    if (first !== -1 && last !== -1) {
      try {
        return JSON.parse(cleaned.slice(first, last + 1));
      } catch (_) {
        // fall through
      }
    }
    const err = new Error('AI response could not be parsed as JSON');
    err.status = 502;
    err.raw = raw;
    throw err;
  }
}

async function generateJSON(prompt) {
  if (!process.env.GEMINI_API_KEY) {
    const err = new Error('GEMINI_API_KEY is not configured on the server');
    err.status = 500;
    throw err;
  }
  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      temperature: 0.4,
      responseMimeType: 'application/json',
    },
  });
  const text = response.text;
  return safeParseJSON(text);
}

/* -------------------------------------------------------------------------- */
/* 1. Resume analysis                                                        */
/* -------------------------------------------------------------------------- */

export async function analyzeResume(resumeText) {
  const prompt = `
You are a senior technical recruiter and career coach. Analyze the resume text below and
return ONLY a JSON object (no markdown, no commentary) with this exact shape:

{
  "candidate": {
    "name": string | null,
    "email": string | null,
    "phone": string | null
  },
  "skills": string[],
  "technologies": string[],
  "projects": [{ "name": string, "summary": string, "technologies": string[] }],
  "experience": [{ "role": string, "company": string, "duration": string, "summary": string }],
  "education": [{ "degree": string, "institution": string, "year": string }],
  "certifications": string[],
  "achievements": string[],
  "suitable_job_roles": string[],
  "resume_summary": string,
  "strengths": string[],
  "weaknesses": string[],
  "missing_skills": string[],
  "readiness_score": number,
  "resume_score": number
}

Rules:
- readiness_score and resume_score are integers 0-100, based on how complete, relevant, and
  interview-ready the resume content is.
- If a field truly cannot be found, use null (for scalars) or an empty array (for lists). Never
  invent data that is not implied by the resume.
- Keep resume_summary to 3-5 sentences, written directly to the candidate ("You have...").

RESUME TEXT:
"""
${resumeText.slice(0, 20000)}
"""
`;
  return generateJSON(prompt);
}

/* -------------------------------------------------------------------------- */
/* 2. Question generation                                                    */
/* -------------------------------------------------------------------------- */

export async function generateInterviewQuestions({ resumeAnalysis, resumeText, targetRole, count = 20 }) {
  const prompt = `
You are an expert interview panel across FAANG, product companies, and Indian IT services firms
(TCS, Infosys, Accenture, Wipro). Based on the candidate profile below, generate ${count} interview
questions tailored to their actual skills, projects, and experience.

CANDIDATE PROFILE (JSON):
${JSON.stringify(resumeAnalysis).slice(0, 8000)}

TARGET ROLE (if provided, bias questions toward it): ${targetRole || 'inferred from resume'}

Return ONLY a JSON array. Each item must have this exact shape:

{
  "question": string,
  "category": "technical" | "behavioral" | "project" | "system_design" | "coding" | "hr",
  "difficulty": "easy" | "medium" | "hard",
  "frequency": "most_asked" | "frequently_asked" | "advanced",
  "company_tags": string[],
  "detailed_answer": string,
  "explanation": string,
  "key_concepts": string[],
  "common_mistakes": string[],
  "interview_tips": string,
  "resources": [
    { "title": string, "description": string, "url": string, "source": string }
  ]
}

Rules:
- Cover a spread: technical fundamentals from their listed skills, at least 3 questions that dig
  into specific projects on the resume by name, a few behavioral/HR questions, and (if their
  background suggests it) system design or DSA questions.
- detailed_answer must be thorough (150-300 words), correct, and structured so a candidate could
  actually learn from it.
- resources must link to REAL, well-known trustworthy documentation or learning sites relevant to
  the question's topic (e.g. developer.mozilla.org, docs.microsoft.com, react.dev, nodejs.org,
  expressjs.com, postgresql.org, supabase.com/docs, docs.aws.amazon.com, geeksforgeeks.org,
  freecodecamp.org, w3schools.com). Only include a resource if you are confident the domain and
  general topic page genuinely exist; prefer a domain's general docs/section URL over guessing an
  exact deep link you are unsure of. Provide 1-3 resources per question.
- company_tags: realistic guesses (e.g. ["Amazon","TCS"]) based on question style, or [] if generic.

RESUME TEXT (for extra grounding):
"""
${(resumeText || '').slice(0, 6000)}
"""
`;
  return generateJSON(prompt);
}

/* -------------------------------------------------------------------------- */
/* 3. Answer evaluation (single Q&A, used live during mock interview)        */
/* -------------------------------------------------------------------------- */

export async function evaluateAnswer({ question, expectedAnswer, transcript }) {
  const prompt = `
You are an expert interview coach and English communication trainer. Evaluate the candidate's
spoken answer (given here as a speech-to-text transcript, so minor transcription artifacts are
expected and should not be penalized as grammar errors).

QUESTION:
${question}

EXPECTED / MODEL ANSWER (for reference only):
${expectedAnswer || 'N/A'}

CANDIDATE'S SPOKEN TRANSCRIPT:
"""
${transcript}
"""

Return ONLY a JSON object with this exact shape:

{
  "accuracy_score": number,
  "grammar_score": number,
  "fluency_score": number,
  "confidence_score": number,
  "completeness_score": number,
  "relevance_score": number,
  "overall_score": number,
  "grammar_mistakes": [{ "original": string, "corrected": string, "explanation": string }],
  "filler_words_detected": [{ "word": string, "count": number }],
  "strengths": string[],
  "weaknesses": string[],
  "improvement_areas": string[],
  "better_sample_answer": string,
  "summary_feedback": string
}

Rules: all *_score fields are integers 0-100. overall_score is a weighted holistic score
(accuracy 35%, relevance 20%, completeness 15%, grammar 15%, fluency 15%). Ground every mistake
and suggestion in the actual transcript text - do not invent errors that aren't there. If the
transcript is empty or nonsensical, scores should be low and improvement_areas should say so
directly but constructively.
`;
  return generateJSON(prompt);
}

/* -------------------------------------------------------------------------- */
/* 4. Final end-to-end interview report                                      */
/* -------------------------------------------------------------------------- */

export async function generateFinalReport({ sessionQA }) {
  const prompt = `
You are the lead interview coach compiling a final report after a full mock interview session.
Below is the list of questions asked, the candidate's transcripts, and per-answer evaluations
already computed. Synthesize these into one cohesive final report.

SESSION DATA (JSON array of { question, transcript, evaluation }):
${JSON.stringify(sessionQA).slice(0, 18000)}

Return ONLY a JSON object with this exact shape:

{
  "overall_score": number,
  "technical_score": number,
  "communication_score": number,
  "grammar_score": number,
  "confidence_score": number,
  "project_explanation_score": number,
  "strengths": string[],
  "weaknesses": string[],
  "improvement_areas": [{ "area": string, "suggestion": string }],
  "improvement_plan": [{ "week": string, "focus": string, "actions": string[] }],
  "ai_summary": string,
  "badges_earned": string[]
}

Rules: all *_score fields are integers 0-100 and should be consistent with the per-answer
evaluations provided (aggregate them, don't invent new numbers from nothing). improvement_plan
should be a realistic 2-4 week plan. badges_earned: choose from
["Resume Master","Communication Expert","Interview Champion","Grammar Guru","Consistency Streak"]
only if genuinely earned based on the scores (e.g. Communication Expert only if communication and
grammar scores are both 80+). ai_summary should be 4-6 encouraging but honest sentences directly
addressed to the candidate.
`;
  return generateJSON(prompt);
}

export default {
  analyzeResume,
  generateInterviewQuestions,
  evaluateAnswer,
  generateFinalReport,
};
