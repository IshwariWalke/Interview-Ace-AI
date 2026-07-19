import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { supabaseAdmin } from '../config/supabaseClient.js';
import { evaluateAnswer, generateFinalReport } from '../services/geminiService.js';

const router = Router();
router.use(requireAuth);

/** POST /api/interview/start  body: { resumeId?, mode, avatar } */
router.post(
  '/start',
  asyncHandler(async (req, res) => {
    const { resumeId, mode = 'mixed', avatar = 'female' } = req.body;
    const { data, error } = await supabaseAdmin
      .from('mock_interviews')
      .insert({ user_id: req.user.id, resume_id: resumeId ?? null, mode, avatar })
      .select()
      .single();
    if (error) throw Object.assign(new Error(error.message), { status: 500 });
    res.status(201).json({ session: data });
  })
);

/**
 * POST /api/interview/:sessionId/answer
 * body: { questionId?, questionText, transcript }
 * Scores the answer immediately via Gemini and stores both the raw answer and its evaluation.
 */
router.post(
  '/:sessionId/answer',
  asyncHandler(async (req, res) => {
    const { sessionId } = req.params;
    const { questionId, questionText, transcript } = req.body;
    if (!questionText || typeof transcript !== 'string') {
      return res.status(400).json({ error: 'questionText and transcript are required' });
    }

    const { data: session, error: sessErr } = await supabaseAdmin
      .from('mock_interviews')
      .select('id')
      .eq('id', sessionId)
      .eq('user_id', req.user.id)
      .single();
    if (sessErr || !session) return res.status(404).json({ error: 'Interview session not found' });

    let expectedAnswer = null;
    if (questionId) {
      const { data: q } = await supabaseAdmin
        .from('questions')
        .select('detailed_answer')
        .eq('id', questionId)
        .single();
      expectedAnswer = q?.detailed_answer ?? null;
    }

    const { data: answerRow, error: answerErr } = await supabaseAdmin
      .from('interview_answers')
      .insert({
        session_id: sessionId,
        question_id: questionId ?? null,
        question_text: questionText,
        transcript,
      })
      .select()
      .single();
    if (answerErr) throw Object.assign(new Error(answerErr.message), { status: 500 });

    const evaluation = await evaluateAnswer({ question: questionText, expectedAnswer, transcript });

    const { data: evalRow, error: evalErr } = await supabaseAdmin
      .from('evaluations')
      .insert({
        answer_id: answerRow.id,
        accuracy_score: evaluation.accuracy_score,
        grammar_score: evaluation.grammar_score,
        fluency_score: evaluation.fluency_score,
        confidence_score: evaluation.confidence_score,
        completeness_score: evaluation.completeness_score,
        relevance_score: evaluation.relevance_score,
        overall_score: evaluation.overall_score,
        grammar_mistakes: evaluation.grammar_mistakes ?? [],
        filler_words_detected: evaluation.filler_words_detected ?? [],
        strengths: evaluation.strengths ?? [],
        weaknesses: evaluation.weaknesses ?? [],
        improvement_areas: evaluation.improvement_areas ?? [],
        better_sample_answer: evaluation.better_sample_answer,
        summary_feedback: evaluation.summary_feedback,
      })
      .select()
      .single();
    if (evalErr) throw Object.assign(new Error(evalErr.message), { status: 500 });

    res.status(201).json({ answer: answerRow, evaluation: evalRow });
  })
);

/** POST /api/interview/:sessionId/end — aggregate everything into a final report */
router.post(
  '/:sessionId/end',
  asyncHandler(async (req, res) => {
    const { sessionId } = req.params;

    const { data: session, error: sessErr } = await supabaseAdmin
      .from('mock_interviews')
      .select('id, user_id')
      .eq('id', sessionId)
      .eq('user_id', req.user.id)
      .single();
    if (sessErr || !session) return res.status(404).json({ error: 'Interview session not found' });

    const { data: answers, error: ansErr } = await supabaseAdmin
      .from('interview_answers')
      .select('question_text, transcript, evaluations(*)')
      .eq('session_id', sessionId)
      .order('answered_at', { ascending: true });
    if (ansErr) throw Object.assign(new Error(ansErr.message), { status: 500 });

    if (!answers.length) {
      return res.status(400).json({ error: 'No answers recorded for this session yet' });
    }

    const sessionQA = answers.map((a) => ({
      question: a.question_text,
      transcript: a.transcript,
      evaluation: a.evaluations?.[0] ?? a.evaluations ?? null,
    }));

    const report = await generateFinalReport({ sessionQA });

    const { data: reportRow, error: reportErr } = await supabaseAdmin
      .from('reports')
      .insert({
        session_id: sessionId,
        user_id: req.user.id,
        overall_score: report.overall_score,
        technical_score: report.technical_score,
        communication_score: report.communication_score,
        grammar_score: report.grammar_score,
        confidence_score: report.confidence_score,
        project_explanation_score: report.project_explanation_score,
        strengths: report.strengths ?? [],
        weaknesses: report.weaknesses ?? [],
        improvement_areas: report.improvement_areas ?? [],
        improvement_plan: report.improvement_plan ?? [],
        ai_summary: report.ai_summary,
        badges_earned: report.badges_earned ?? [],
      })
      .select()
      .single();
    if (reportErr) throw Object.assign(new Error(reportErr.message), { status: 500 });

    await supabaseAdmin
      .from('mock_interviews')
      .update({ status: 'completed', ended_at: new Date().toISOString() })
      .eq('id', sessionId);

    await supabaseAdmin.from('user_progress').insert({
      user_id: req.user.id,
      report_id: reportRow.id,
      overall_score: report.overall_score,
      grammar_score: report.grammar_score,
      technical_score: report.technical_score,
    });

    for (const badge of report.badges_earned ?? []) {
      await supabaseAdmin
        .from('badges')
        .upsert({ user_id: req.user.id, name: badge }, { onConflict: 'user_id,name' });
    }

    await supabaseAdmin
      .from('activity_logs')
      .insert({ user_id: req.user.id, action: 'interview_completed', metadata: { sessionId } });

    res.status(201).json({ report: reportRow });
  })
);

/** GET /api/interview/:sessionId — full session transcript with per-answer evaluations */
router.get(
  '/:sessionId',
  asyncHandler(async (req, res) => {
    const { data: session, error } = await supabaseAdmin
      .from('mock_interviews')
      .select('*, interview_answers(*, evaluations(*))')
      .eq('id', req.params.sessionId)
      .eq('user_id', req.user.id)
      .single();
    if (error || !session) return res.status(404).json({ error: 'Interview session not found' });
    res.json({ session });
  })
);

export default router;
