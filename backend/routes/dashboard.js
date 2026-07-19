import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { supabaseAdmin } from '../config/supabaseClient.js';

const router = Router();
router.use(requireAuth);

/** GET /api/dashboard — the cards + latest scores shown on the dashboard */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const userId = req.user.id;

    const [{ data: resumes }, { data: questions }, { data: sessions }, { data: reports }, { data: profile }] =
      await Promise.all([
        supabaseAdmin.from('resumes').select('id, resume_analysis(readiness_score, resume_score)').eq('user_id', userId),
        supabaseAdmin.from('questions').select('id').eq('user_id', userId),
        supabaseAdmin.from('mock_interviews').select('id, status').eq('user_id', userId),
        supabaseAdmin
          .from('reports')
          .select('overall_score, grammar_score, technical_score, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        supabaseAdmin.from('profiles').select('streak_count').eq('id', userId).single(),
      ]);

    const latestAnalysis = resumes?.[0]?.resume_analysis?.[0] ?? resumes?.[0]?.resume_analysis ?? null;
    const completedInterviews = (sessions || []).filter((s) => s.status === 'completed');

    const avg = (arr, key) =>
      arr.length ? Math.round(arr.reduce((sum, r) => sum + (r[key] || 0), 0) / arr.length) : 0;

    res.json({
      resume_score: latestAnalysis?.resume_score ?? 0,
      readiness_score: latestAnalysis?.readiness_score ?? 0,
      questions_prepared: questions?.length ?? 0,
      mock_interviews_completed: completedInterviews.length,
      average_score: avg(reports || [], 'overall_score'),
      grammar_score: avg(reports || [], 'grammar_score'),
      technical_score: avg(reports || [], 'technical_score'),
      streak_count: profile?.streak_count ?? 0,
      score_history: (reports || []).slice(0, 20).reverse(), // for the "progress over time" chart
    });
  })
);

export default router;
