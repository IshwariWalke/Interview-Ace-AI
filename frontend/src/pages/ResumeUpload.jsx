import { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { UploadCloud, FileText, CheckCircle2, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { resumeApi, questionsApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { Waveform } from '@/components/Waveform';
import { CardSkeleton } from '@/components/Skeleton';

export default function ResumeUpload() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const inputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);

  const { data: resumes, isLoading } = useQuery({ queryKey: ['resumes'], queryFn: resumeApi.list });
  const latest = resumes?.[0];
  const analysis = latest?.resume_analysis?.[0] || latest?.resume_analysis;

  const uploadMutation = useMutation({
    mutationFn: resumeApi.upload,
    onSuccess: () => {
      toast.success('Resume analyzed! Here is what we found.');
      queryClient.invalidateQueries({ queryKey: ['resumes'] });
    },
    onError: (err) => toast.error(err.message),
  });

  const generateMutation = useMutation({
    mutationFn: () => questionsApi.generate(latest.id),
    onSuccess: () => {
      toast.success('Questions generated!');
      navigate('/questions');
    },
    onError: (err) => toast.error(err.message),
  });

  const handleFile = (file) => {
    if (!file) return;
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowed.includes(file.type)) {
      toast.error('Please upload a PDF or DOCX file');
      return;
    }
    uploadMutation.mutate(file);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Upload your resume</h1>
        <p className="text-sm text-ink-muted">
          We read it end to end — skills, projects, experience — to build questions around your
          real background.
        </p>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
        onClick={() => inputRef.current?.click()}
        className={`card flex cursor-pointer flex-col items-center justify-center gap-3 border-2 border-dashed py-16 transition-colors ${
          dragOver ? 'border-brand-purple bg-white/5' : 'border-white/10'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        {uploadMutation.isPending ? (
          <>
            <Waveform active bars={5} />
            <p className="text-sm text-ink-muted">Reading and analyzing your resume…</p>
          </>
        ) : (
          <>
            <UploadCloud className="text-brand-purple" size={32} />
            <p className="font-medium">Drag & drop your resume, or click to browse</p>
            <p className="text-xs text-ink-muted">PDF or DOCX, up to 8MB</p>
          </>
        )}
      </div>

      {isLoading && <CardSkeleton />}

      {analysis && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="text-brand-cyan" size={20} />
              <h2 className="font-display text-lg font-semibold">{latest.file_name}</h2>
            </div>
            <span className="badge bg-brand-gradient-soft text-brand-cyan">
              <CheckCircle2 size={14} /> Analyzed
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ScoreStat label="Resume score" value={analysis.resume_score} />
            <ScoreStat label="Interview readiness" value={analysis.readiness_score} />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink-muted">Summary</h3>
            <p className="mt-1 text-sm">{analysis.resume_summary}</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            <TagList title="Strengths" items={analysis.strengths} tone="text-brand-cyan" />
            <TagList title="Weaknesses" items={analysis.weaknesses} tone="text-orange-400" />
            <TagList title="Missing skills" items={analysis.missing_skills} tone="text-red-400" />
          </div>

          <div>
            <h3 className="text-sm font-semibold text-ink-muted">Suitable roles</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {(analysis.suitable_job_roles || []).map((role) => (
                <span key={role} className="badge bg-white/5">{role}</span>
              ))}
            </div>
          </div>

          <Button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}>
            {generateMutation.isPending ? 'Generating questions…' : 'Generate interview questions'}
            <ArrowRight size={16} />
          </Button>
        </motion.div>
      )}
    </div>
  );
}

function ScoreStat({ label, value }) {
  return (
    <div className="rounded-lg bg-white/5 p-4">
      <p className="text-xs text-ink-muted">{label}</p>
      <p className="mt-1 font-mono text-3xl font-semibold">{value ?? 0}<span className="text-sm text-ink-muted">/100</span></p>
    </div>
  );
}

function TagList({ title, items, tone }) {
  if (!items?.length) return null;
  return (
    <div>
      <h3 className={`text-sm font-semibold ${tone}`}>{title}</h3>
      <ul className="mt-1 space-y-1 text-sm text-ink-muted">
        {items.map((item) => (
          <li key={item}>• {item}</li>
        ))}
      </ul>
    </div>
  );
}
