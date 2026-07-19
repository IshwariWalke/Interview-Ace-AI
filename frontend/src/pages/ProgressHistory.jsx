import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { progressApi, reportsApi } from '@/api/endpoints';
import { CardSkeleton } from '@/components/Skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { useState } from 'react';

export default function ProgressHistory() {
  const [granularity, setGranularity] = useState('weekly');
  const { data: progress, isLoading } = useQuery({ queryKey: ['progress'], queryFn: progressApi.get });
  const { data: reports } = useQuery({ queryKey: ['reports'], queryFn: reportsApi.list });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Progress tracking</h1>
        <p className="text-sm text-ink-muted">Your improvement trends across every mock interview.</p>
      </div>

      {isLoading ? (
        <CardSkeleton />
      ) : (
        <div className="card">
          <Tabs value={granularity} onValueChange={setGranularity}>
            <TabsList>
              <TabsTrigger value="weekly">Weekly</TabsTrigger>
              <TabsTrigger value="monthly">Monthly</TabsTrigger>
            </TabsList>
            <TabsContent value="weekly">
              <ProgressChart data={progress?.weekly} />
            </TabsContent>
            <TabsContent value="monthly">
              <ProgressChart data={progress?.monthly} />
            </TabsContent>
          </Tabs>
        </div>
      )}

      <div className="card">
        <h2 className="font-display text-lg font-semibold">Past interviews</h2>
        <div className="mt-4 divide-y divide-white/5">
          {reports?.length ? (
            reports.map((r) => (
              <Link
                key={r.id}
                to={`/report/${r.session_id}`}
                className="flex items-center justify-between py-3 text-sm hover:text-brand-cyan"
              >
                <span>{new Date(r.created_at).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                <span className="font-mono">{r.overall_score}/100</span>
              </Link>
            ))
          ) : (
            <p className="py-6 text-center text-sm text-ink-muted">No completed interviews yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function ProgressChart({ data }) {
  if (!data?.length) {
    return <p className="py-12 text-center text-sm text-ink-muted">Not enough data yet — complete a few mock interviews.</p>;
  }
  return (
    <div className="mt-4 h-64">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="period" stroke="#94A3B8" fontSize={12} />
          <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={12} />
          <Tooltip contentStyle={{ background: '#12172A', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8 }} />
          <Bar dataKey="average_score" fill="#9333EA" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
