import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { supabaseAdmin } from '../config/supabaseClient.js';
import { generateInterviewQuestions } from '../services/geminiService.js';

const router = Router();
router.use(requireAuth);

/**
 * POST /api/questions/generate
 * body: { resumeId, targetRole?, count? }
 * Generates questions via Gemini grounded in the resume's analysis + raw text,
 * then persists questions and their linked resources.
 */
router.post(
  '/generate',
  asyncHandler(async (req, res) => {
    const { resumeId, targetRole, count } = req.body;
    if (!resumeId) return res.status(400).json({ error: 'resumeId is required' });

    const { data: resume, error: resumeErr } = await supabaseAdmin
      .from('resumes')
      .select('*, resume_analysis(*)')
      .eq('id', resumeId)
      .eq('user_id', req.user.id)
      .single();
    if (resumeErr || !resume) return res.status(404).json({ error: 'Resume not found' });

    const analysis = resume.resume_analysis?.[0] || resume.resume_analysis || {};

    const questions = await generateInterviewQuestions({
      resumeAnalysis: analysis,
      resumeText: resume.raw_text,
      targetRole,
      count: count || 20,
    });

    const inserted = [];
    for (const q of questions) {
      const { data: qRow, error: qErr } = await supabaseAdmin
        .from('questions')
        .insert({
          resume_id: resumeId,
          user_id: req.user.id,
          question: q.question,
          category: q.category,
          difficulty: q.difficulty,
          frequency: q.frequency,
          company_tags: q.company_tags ?? [],
          detailed_answer: q.detailed_answer,
          explanation: q.explanation,
          key_concepts: q.key_concepts ?? [],
          common_mistakes: q.common_mistakes ?? [],
          interview_tips: q.interview_tips,
        })
        .select()
        .single();
      if (qErr) continue; // skip malformed rows rather than failing the whole batch

      if (Array.isArray(q.resources) && q.resources.length) {
        const resourceRows = q.resources
          .filter((r) => r?.url)
          .map((r) => ({
            question_id: qRow.id,
            title: r.title,
            description: r.description,
            url: r.url,
            source: r.source,
          }));
        if (resourceRows.length) {
          await supabaseAdmin.from('resources').insert(resourceRows);
        }
      }
      inserted.push(qRow);
    }

    await supabaseAdmin
      .from('activity_logs')
      .insert({ user_id: req.user.id, action: 'questions_generated', metadata: { resumeId, count: inserted.length } });

    res.status(201).json({ questions: inserted });
  })
);

/** GET /api/questions/:resumeId — list generated questions + resources for a resume */
router.get(
  '/:resumeId',
  asyncHandler(async (req, res) => {
    const { category, difficulty, frequency } = req.query;
    let query = supabaseAdmin
      .from('questions')
      .select('*, resources(*)')
      .eq('resume_id', req.params.resumeId)
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: true });

    if (category) query = query.eq('category', category);
    if (difficulty) query = query.eq('difficulty', difficulty);
    if (frequency) query = query.eq('frequency', frequency);

    const { data, error } = await query;
    if (error) throw Object.assign(new Error(error.message), { status: 500 });
    res.json({ questions: data });
  })
);

export default router;
