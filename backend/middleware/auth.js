import { supabaseAdmin } from '../config/supabaseClient.js';

/**
 * Verifies the Supabase access token sent by the frontend as:
 *   Authorization: Bearer <access_token>
 *
 * We delegate verification to Supabase itself (supabaseAdmin.auth.getUser)
 * instead of manually decoding the JWT, so key rotation / revocation is
 * always respected.
 */
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;

    if (!token) {
      return res.status(401).json({ error: 'Missing bearer token' });
    }

    const { data, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }

    req.user = data.user; // { id, email, ... }
    req.accessToken = token;
    next();
  } catch (err) {
    next(err);
  }
}
