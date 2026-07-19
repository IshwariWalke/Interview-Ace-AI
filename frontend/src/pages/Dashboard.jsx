import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { FileText, Target, ListChecks, Mic, TrendingUp, Type, Cpu, Flame } from 'lucide-react';
import { dashboardApi } from '@/api/endpoints';
import { CardSkeleton } from '@/components/Skeleton';
import { Button } from '@/components/ui/Button';

const cardDefs = [
  { key: 'resume_score', label: 'Resume score', icon: FileText, suffix: '/100' },
  { key: 'readiness_score', label: 'Readiness score', icon: Target, suffix: '/100' },
  { key: 'questions_prepared', label: 'Questions prepared', icon: ListChecks, suffix: '' },
  { key: 'mock_interviews_completed', label: 'Mock interviews done', icon: Mic, suffix: '' },
  { key: 'average_score', label: 'Average score', icon: TrendingUp, suffix: '/100' },
  { key: 'grammar_score', label: 'Grammar score', icon: Type, suffix: '/100' },
  { key: 'technical_score', label: 'Technical score', icon: Cpu, suffix: '/100' },
  { key: 'streak_count', label: 'Day streak', icon: Flame, suffix: ' 🔥' },
];

export default function Dashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: dashboardApi.get });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">Your dashboard</h1>
          <p className="text-sm text-ink-muted">Everything you need before your next interview.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" asChild><Link to="/resume">Upload resume</Link></Button>
          <Button asChild><Link to="/interview/setup">Start mock interview</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)
          : cardDefs.map(({ key, label, icon: Icon, suffix }) => (
              <div key={key} className="card">
                <Icon className="text-brand-cyan" size={20} />
                <p className="mt-3 font-mono text-2xl font-semibold">
                  {data?.[key] ?? 0}
                  <span className="text-sm text-ink-muted">{suffix}</span>
                </p>
                <p className="mt-1 text-xs text-ink-muted">{label}</p>
              </div>
            ))}
      </div>

      <div className="card">
        <h2 className="font-display text-lg font-semibold">Progress over time</h2>
        <p className="text-sm text-ink-muted">Overall score across your last mock interviews.</p>
        <div className="mt-6 h-64">
          {data?.score_history?.length ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.score_history}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="created_at"
                  tickFormatter={(v) => new Date(v).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  stroke="#94A3B8"
                  fontSize={12}
                />
                <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} />
                <Tooltip
                  contentStyle={{ background: '#12172A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8 }}
                  labelFormatter={(v) => new Date(v).toLocaleDateString()}
                />
                <Line type="monotone" dataKey="overall_score" stroke="#9333EA" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="grammar_score" stroke="#22D3EE" strokeWidth={2} dot={{ r: 2 }} />
                <Line type="monotone" dataKey="technical_score" stroke="#4F46E5" strokeWidth={2} dot={{ r: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-ink-muted">
              <p>No mock interviews yet — complete one to start seeing your trend line here.</p>
              <Button size="sm" asChild><Link to="/interview/setup">Start your first mock interview</Link></Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
