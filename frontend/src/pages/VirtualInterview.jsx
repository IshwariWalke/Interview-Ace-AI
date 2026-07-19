import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Mic, Square, ArrowRight, Flag } from 'lucide-react';
import { motion } from 'framer-motion';
import { interviewApi, questionsApi, resumeApi } from '@/api/endpoints';
import { AvatarInterviewer } from '@/components/AvatarInterviewer';
import { Waveform } from '@/components/Waveform';
import { Button } from '@/components/ui/Button';
import { useSpeechRecognition, speakQuestion } from '@/hooks/useSpeechRecognition';

// Fallback generic bank so practice works even without an uploaded resume.
const GENERIC_QUESTIONS = [
  { id: 'g1', question: 'Tell me about yourself and walk me through your background.', category: 'hr' },
  { id: 'g2', question: 'Describe a challenging technical problem you solved recently.', category: 'technical' },
  { id: 'g3', question: 'How do you handle disagreements with a teammate or manager?', category: 'behavioral' },
  { id: 'g4', question: 'Why do you want to work in this role, and why now?', category: 'hr' },
  { id: 'g5', question: 'Walk me through the architecture of a project you are proud of.', category: 'project' },
];

export default function VirtualInterview() {
  const { sessionId } = useParams();
  const navigate = useNavigate();

  const { data: resumes } = useQuery({ queryKey: ['resumes'], queryFn: resumeApi.list });
  const resumeId = resumes?.[0]?.id;
  const { data: bankQuestions } = useQuery({
    queryKey: ['interview-questions', resumeId],
    queryFn: () => questionsApi.list(resumeId),
    enabled: !!resumeId,
  });

  const questions = useMemo(
    () => (bankQuestions?.length ? bankQuestions : GENERIC_QUESTIONS),
    [bankQuestions]
  );

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState('asking'); // asking -> ready -> recording -> reviewing
  const [lastEvaluation, setLastEvaluation] = useState(null);
  const avatarRef = useRef('female');

  const currentQuestion = questions[index];
  const isLast = index === questions.length - 1;

  const { isSupported, isRecording, transcript, interimTranscript, start, stop, reset } = useSpeechRecognition();

  useEffect(() => {
    if (!currentQuestion) return;
    setPhase('asking');
    reset();
    speakQuestion(currentQuestion.question, avatarRef.current, () => setPhase('ready'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, currentQuestion?.id]);

  const submitMutation = useMutation({
    mutationFn: () =>
      interviewApi.submitAnswer(sessionId, {
        questionId: typeof currentQuestion.id === 'string' && currentQuestion.id.startsWith('g') ? null : currentQuestion.id,
        questionText: currentQuestion.question,
        transcript: transcript || '(no speech detected)',
      }),
    onSuccess: (data) => {
      setLastEvaluation(data.evaluation);
      setPhase('reviewing');
    },
    onError: (err) => toast.error(err.message),
  });

  const endMutation = useMutation({
    mutationFn: () => interviewApi.end(sessionId),
    onSuccess: () => navigate(`/report/${sessionId}`),
    onError: (err) => toast.error(err.message),
  });

  const handleStartAnswer = () => {
    if (!isSupported) {
      toast.error('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    setPhase('recording');
    start();
  };

  const handleSubmitAnswer = () => {
    stop();
    submitMutation.mutate();
  };

  const handleNext = () => {
    if (isLast) {
      endMutation.mutate();
    } else {
      setIndex((i) => i + 1);
      setLastEvaluation(null);
    }
  };

  if (!currentQuestion) {
    return <div className="card py-16 text-center text-ink-muted">Loading your interview…</div>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between text-sm text-ink-muted">
        <span>Question {index + 1} of {questions.length}</span>
        <Button variant="ghost" size="sm" onClick={() => endMutation.mutate()} disabled={endMutation.isPending}>
          <Flag size={14} /> End interview now
        </Button>
      </div>

      <div className="card flex flex-col items-center py-8 text-center">
        <AvatarInterviewer avatar={avatarRef.current} speaking={phase === 'asking'} className="h-36 w-36" />
        <p className="mt-4 max-w-md font-display text-lg">{currentQuestion.question}</p>
        {phase === 'asking' && <p className="mt-2 text-xs text-ink-muted">Listen to the question…</p>}
      </div>

      <div className="card">
        {phase === 'reviewing' ? (
          <ReviewPanel evaluation={lastEvaluation} onNext={handleNext} isLast={isLast} loading={endMutation.isPending} />
        ) : (
          <div className="flex flex-col items-center gap-4 py-4">
            <Waveform active={isRecording} bars={6} className="h-10" />
            <div className="min-h-[3rem] max-w-md text-center text-sm text-ink-muted">
              {transcript || interimTranscript ? (
                <p><span className="text-ink">{transcript}</span> <span className="italic">{interimTranscript}</span></p>
              ) : (
                <p>Your live transcript will appear here as you speak.</p>
              )}
            </div>
            {phase !== 'recording' ? (
              <Button onClick={handleStartAnswer} disabled={phase === 'asking'}>
                <Mic size={16} /> Start answer
              </Button>
            ) : (
              <Button variant="destructive" onClick={handleSubmitAnswer} disabled={submitMutation.isPending}>
                <Square size={16} /> {submitMutation.isPending ? 'Scoring your answer…' : 'Submit answer'}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ReviewPanel({ evaluation, onNext, isLast, loading }) {
  if (!evaluation) return null;
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <div className="grid grid-cols-3 gap-3 text-center">
        <Stat label="Accuracy" value={evaluation.accuracy_score} />
        <Stat label="Grammar" value={evaluation.grammar_score} />
        <Stat label="Fluency" value={evaluation.fluency_score} />
      </div>
      <p className="text-sm">{evaluation.summary_feedback}</p>
      {evaluation.grammar_mistakes?.length > 0 && (
        <div className="rounded-lg bg-white/5 p-3 text-sm">
          <p className="mb-1 font-semibold text-orange-400">Grammar corrections</p>
          {evaluation.grammar_mistakes.slice(0, 3).map((m, i) => (
            <p key={i} className="text-ink-muted">
              <span className="line-through">{m.original}</span> → <span className="text-brand-cyan">{m.corrected}</span>
            </p>
          ))}
        </div>
      )}
      <Button className="w-full" onClick={onNext} disabled={loading}>
        {loading ? 'Preparing your report…' : isLast ? 'Finish & see full report' : 'Next question'}
        <ArrowRight size={16} />
      </Button>
    </motion.div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg bg-white/5 p-3">
      <p className="font-mono text-xl font-semibold">{value ?? 0}</p>
      <p className="text-xs text-ink-muted">{label}</p>
    </div>
  );
}
