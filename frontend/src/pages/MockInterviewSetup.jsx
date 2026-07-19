import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Cpu, Users, Shuffle, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { resumeApi, interviewApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';

const modes = [
  { value: 'technical', label: 'Technical', icon: Cpu, copy: 'Deep dives on your skills, projects, and system design.' },
  { value: 'hr', label: 'HR / Behavioral', icon: Users, copy: 'Communication, teamwork, and situational questions.' },
  { value: 'mixed', label: 'Mixed', icon: Shuffle, copy: 'A realistic blend of both — closest to a real loop.' },
];

export default function MockInterviewSetup() {
  const navigate = useNavigate();
  const { data: resumes } = useQuery({ queryKey: ['resumes'], queryFn: resumeApi.list });
  const [mode, setMode] = useState('mixed');
  const [avatar, setAvatar] = useState('female');

  const startMutation = useMutation({
    mutationFn: () => interviewApi.start({ resumeId: resumes?.[0]?.id, mode, avatar }),
    onSuccess: (session) => navigate(`/interview/${session.id}`),
    onError: (err) => toast.error(err.message),
  });

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="text-center">
        <h1 className="font-display text-2xl font-semibold">Set up your mock interview</h1>
        <p className="mt-1 text-sm text-ink-muted">Choose a mode and an interviewer, then start talking.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {modes.map((m) => (
          <button
            key={m.value}
            onClick={() => setMode(m.value)}
            className={cn(
              'card text-left transition-all',
              mode === m.value ? 'ring-2 ring-brand-purple' : 'hover:bg-white/5'
            )}
          >
            <m.icon className="text-brand-cyan" size={22} />
            <h3 className="mt-3 font-display font-semibold">{m.label}</h3>
            <p className="mt-1 text-xs text-ink-muted">{m.copy}</p>
          </button>
        ))}
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold text-ink-muted">Choose your interviewer</h3>
        <div className="grid grid-cols-2 gap-4">
          {['female', 'male'].map((a) => (
            <button
              key={a}
              onClick={() => setAvatar(a)}
              className={cn(
                'card flex items-center gap-3 text-left transition-all',
                avatar === a ? 'ring-2 ring-brand-purple' : 'hover:bg-white/5'
              )}
            >
              <User className="text-brand-purple" size={22} />
              <span className="font-medium capitalize">{a} interviewer</span>
            </button>
          ))}
        </div>
      </div>

      {!resumes?.length && (
        <p className="text-center text-xs text-orange-400">
          Tip: upload a resume first for questions grounded in your real experience — you can still
          practice with general questions without one.
        </p>
      )}

      <Button
        size="lg"
        className="w-full"
        onClick={() => startMutation.mutate()}
        disabled={startMutation.isPending}
      >
        {startMutation.isPending ? 'Setting up your interview room…' : 'Start mock interview'}
      </Button>
    </div>
  );
}
