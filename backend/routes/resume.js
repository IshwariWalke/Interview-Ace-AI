import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { supabaseAdmin } from '../config/supabaseClient.js';
import { extractResumeText } from '../services/resumeParser.js';
import { analyzeResume } from '../services/geminiService.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    if (allowed.includes(file.mimetype)) return cb(null, true);
    cb(new Error('Only PDF or DOCX files are allowed'));
  },
});

router.use(requireAuth);

/**
 * POST /api/resume/upload
 * multipart/form-data, field name "resume"
 * Uploads to Supabase Storage, extracts text, runs Gemini analysis, persists everything.
 */
router.post(
  '/upload',
  upload.single('resume'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded (field name must be "resume")' });
    }

    const userId = req.user.id;
    const storagePath = `${userId}/${uuidv4()}-${req.file.originalname}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from('resumes')
      .upload(storagePath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false,
      });
    if (uploadError) throw Object.assign(new Error(uploadError.message), { status: 500 });

    const rawText = await extractResumeText(req.file.buffer, req.file.mimetype, req.file.originalname);

    const { data: resume, error: insertError } = await supabaseAdmin
      .from('resumes')
      .insert({
        user_id: userId,
        file_name: req.file.originalname,
        storage_path: storagePath,
        mime_type: req.file.mimetype,
        raw_text: rawText,
        status: 'parsed',
      })
      .select()
      .single();
    if (insertError) throw Object.assign(new Error(insertError.message), { status: 500 });

    let analysis;
    try {
      analysis = await analyzeResume(rawText);
    } catch (err) {
      await supabaseAdmin.from('resumes').update({ status: 'failed' }).eq('id', resume.id);
      throw err;
    }

    const { data: analysisRow, error: analysisError } = await supabaseAdmin
      .from('resume_analysis')
      .insert({
        resume_id: resume.id,
        user_id: userId,
        candidate_name: analysis.candidate?.name ?? null,
        candidate_email: analysis.candidate?.email ?? null,
        candidate_phone: analysis.candidate?.phone ?? null,
        skills: analysis.skills ?? [],
        technologies: analysis.technologies ?? [],
        projects: analysis.projects ?? [],
        experience: analysis.experience ?? [],
        education: analysis.education ?? [],
        certifications: analysis.certifications ?? [],
        achievements: analysis.achievements ?? [],
        suitable_job_roles: analysis.suitable_job_roles ?? [],
        resume_summary: analysis.resume_summary ?? '',
        strengths: analysis.strengths ?? [],
        weaknesses: analysis.weaknesses ?? [],
        missing_skills: analysis.missing_skills ?? [],
        readiness_score: analysis.readiness_score ?? 0,
        resume_score: analysis.resume_score ?? 0,
      })
      .select()
      .single();
    if (analysisError) throw Object.assign(new Error(analysisError.message), { status: 500 });

    await supabaseAdmin.from('resumes').update({ status: 'analyzed' }).eq('id', resume.id);
    await supabaseAdmin
      .from('activity_logs')
      .insert({ user_id: userId, action: 'resume_uploaded', metadata: { resume_id: resume.id } });

    res.status(201).json({ resume, analysis: analysisRow });
  })
);

/** GET /api/resume — list current user's resumes, most recent first */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from('resumes')
      .select('*, resume_analysis(*)')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });
    if (error) throw Object.assign(new Error(error.message), { status: 500 });
    res.json({ resumes: data });
  })
);

/** GET /api/resume/:id — single resume + its analysis */
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { data, error } = await supabaseAdmin
      .from('resumes')
      .select('*, resume_analysis(*)')
      .eq('id', req.params.id)
      .eq('user_id', req.user.id)
      .single();
    if (error) throw Object.assign(new Error('Resume not found'), { status: 404 });
    res.json({ resume: data });
  })
);

export default router;
