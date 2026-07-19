import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { supabaseAdmin } from '../config/supabaseClient.js';

const router = Router();
router.use(requireAuth);

/** GET /api/progress — full score history plus weekly/monthly rollups */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from('user_progress')
      .select('*')
      .eq('user_id', req.user.id)
      .order('recorded_at', { ascending: true });
    if (error) throw Object.assign(new Error(error.message), { status: 500 });

    const groupBy = (rows, unit) => {
      const buckets = {};
      for (const row of rows) {
        const d = new Date(row.recorded_at);
        const key =
          unit === 'week'
            ? `${d.getFullYear()}-W${Math.ceil((d.getDate() - d.getDay() + 1) / 7)}-${d.getMonth() + 1}`
            : `${d.getFullYear()}-${d.getMonth() + 1}`;
        if (!buckets[key]) buckets[key] = { period: key, scores: [] };
        buckets[key].scores.push(row.overall_score || 0);
      }
      return Object.values(buckets).map((b) => ({
        period: b.period,
        average_score: Math.round(b.scores.reduce((s, v) => s + v, 0) / b.scores.length),
        sessions: b.scores.length,
      }));
    };

    res.json({
      history: data,
      weekly: groupBy(data, 'week'),
      monthly: groupBy(data, 'month'),
    });
  })
);

export default router;
