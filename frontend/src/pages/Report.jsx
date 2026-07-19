import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, ArrowRight } from 'lucide-react';
import { reportsApi } from '@/api/endpoints';
import { ScoreRing } from '@/components/ScoreRing';
import { CardSkeleton } from '@/components/Skeleton';
import { Button } from '@/components/ui/Button';

export default function Report() {
  const { sessionId } = useParams();
  const { data: report, isLoading } = useQuery({
    queryKey: ['report', sessionId],
    queryFn: () => reportsApi.get(sessionId),
  });

  if (isLoading) return <CardSkeleton />;
  if (!report) return <div className="card py-16 text-center text-ink-muted">Report not found.</div>;

  const subScores = [
    { label: 'Technical', value: report.technical_score },
    { label: 'Communication', value: report.communication_score },
    { label: 'Grammar', value: report.grammar_score },
    { label: 'Confidence', value: report.confidence_score },
    { label: 'Project explanation', value: report.project_explanation_score },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="card flex flex-col items-center gap-4 text-center">
        <h1 className="font-display text-2xl font-semibold">Your interview report</h1>
        <ScoreRing score={report.overall_score} size={140} strokeWidth={10} label="Overall score" />
        <p className="max-w-lg text-sm text-ink-muted">{report.ai_summary}</p>
        {report.badges_earned?.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2">
            {report.badges_earned.map((b) => (
              <span key={b} className="badge bg-brand-gradient-soft text-brand-cyan">
                <Award size={12} /> {b}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="font-display text-lg font-semibold">Score breakdown</h2>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-5">
          {subScores.map((s) => (
            <div key={s.label} className="rounded-lg bg-white/5 p-3 text-center">
              <p className="font-mono text-xl font-semibold">{s.value ?? 0}</p>
              <p className="text-xs text-ink-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="card">
          <h2 className="font-display text-base font-semibold text-brand-cyan">Strengths</h2>
          <ul className="mt-2 space-y-1 text-sm text-ink-muted">
            {(report.strengths || []).map((s) => <li key={s}>• {s}</li>)}
          </ul>
        </div>
        <div className="card">
          <h2 className="font-display text-base font-semibold text-orange-400">Weaknesses</h2>
          <ul className="mt-2 space-y-1 text-sm text-ink-muted">
            {(report.weaknesses || []).map((w) => <li key={w}>• {w}</li>)}
          </ul>
        </div>
      </div>

      <div className="card">
        <h2 className="font-display text-lg font-semibold">Areas to improve</h2>
        <div className="mt-4 space-y-3">
          {(report.improvement_areas || []).map((area, i) => (
            <div key={i} className="rounded-lg bg-white/5 p-4">
              <p className="font-medium">{area.area}</p>
              <p className="mt-1 text-sm text-ink-muted">{area.suggestion}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="font-display text-lg font-semibold">Your improvement plan</h2>
        <div className="mt-4 space-y-4">
          {(report.improvement_plan || []).map((week, i) => (
            <div key={i} className="border-l-2 border-brand-purple pl-4">
              <p className="text-xs font-semibold text-brand-cyan">{week.week}</p>
              <p className="font-medium">{week.focus}</p>
              <ul className="mt-1 space-y-1 text-sm text-ink-muted">
                {(week.actions || []).map((a) => <li key={a}>• {a}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <Button variant="secondary" asChild><Link to="/progress">View all reports</Link></Button>
        <Button asChild><Link to="/interview/setup">Practice again<ArrowRight size={16} /></Link></Button>
      </div>
    </div>
  );
}
