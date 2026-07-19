import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { supabaseAdmin } from '../config/supabaseClient.js';

const router = Router();
router.use(requireAuth);

/** GET /api/reports — all past reports for the current user, newest first */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from('reports')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
    if (error) throw Object.assign(new Error(error.message), { status: 500 });
    res.json({ reports: data });
  })
);

/** GET /api/reports/:sessionId — single report by its mock_interviews session id */
router.get(
  '/:sessionId',
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from('reports')
      .select('*')
      .eq('session_id', req.params.sessionId)
      .eq('user_id', req.user.id)
      .single();
    if (error || !data) return res.status(404).json({ error: 'Report not found' });
    res.json({ report: data });
  })
);

export default router;
