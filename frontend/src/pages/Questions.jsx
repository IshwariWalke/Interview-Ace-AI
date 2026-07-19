import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ExternalLink, Lightbulb, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { resumeApi, questionsApi } from '@/api/endpoints';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { CardSkeleton } from '@/components/Skeleton';

const difficultyColor = { easy: 'text-brand-cyan', medium: 'text-orange-400', hard: 'text-red-400' };
const frequencyLabel = { most_asked: 'Most asked', frequently_asked: 'Frequently asked', advanced: 'Advanced' };

export default function Questions() {
  const { data: resumes } = useQuery({ queryKey: ['resumes'], queryFn: resumeApi.list });
  const latestResumeId = resumes?.[0]?.id;

  const [category, setCategory] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [openId, setOpenId] = useState(null);

  const { data: questions, isLoading } = useQuery({
    queryKey: ['questions', latestResumeId, category, difficulty],
    queryFn: () =>
      questionsApi.list(latestResumeId, {
        category: category === 'all' ? undefined : category,
        difficulty: difficulty === 'all' ? undefined : difficulty,
      }),
    enabled: !!latestResumeId,
  });

  if (!latestResumeId) {
    return (
      <div className="card py-16 text-center">
        <p className="text-ink-muted">Upload a resume first to generate tailored questions.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Your interview questions</h1>
        <p className="text-sm text-ink-muted">Tailored to your resume, with detailed answers and trusted resources.</p>
      </div>

      <div className="flex flex-wrap gap-4">
        <Tabs value={category} onValueChange={setCategory}>
          <TabsList>
            {['all', 'technical', 'behavioral', 'project', 'system_design', 'coding', 'hr'].map((c) => (
              <TabsTrigger key={c} value={c}>{c === 'all' ? 'All' : c.replace('_', ' ')}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Tabs value={difficulty} onValueChange={setDifficulty}>
          <TabsList>
            {['all', 'easy', 'medium', 'hard'].map((d) => (
              <TabsTrigger key={d} value={d}>{d === 'all' ? 'Any difficulty' : d}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <div className="space-y-3">
        {isLoading && Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} />)}

        {!isLoading && questions?.length === 0 && (
          <div className="card py-12 text-center text-ink-muted">No questions match these filters yet.</div>
        )}

        {questions?.map((q) => (
          <div key={q.id} className="card cursor-pointer" onClick={() => setOpenId(openId === q.id ? null : q.id)}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="mb-2 flex flex-wrap gap-2 text-xs">
                  <span className={`badge bg-white/5 ${difficultyColor[q.difficulty]}`}>{q.difficulty}</span>
                  <span className="badge bg-white/5 text-ink-muted">{frequencyLabel[q.frequency] || q.frequency}</span>
                  <span className="badge bg-white/5 text-ink-muted capitalize">{q.category?.replace('_', ' ')}</span>
                  {(q.company_tags || []).map((tag) => (
                    <span key={tag} className="badge bg-brand-gradient-soft text-brand-cyan">{tag}</span>
                  ))}
                </div>
                <h3 className="font-display text-base font-medium">{q.question}</h3>
              </div>
              <ChevronDown
                className={`shrink-0 text-ink-muted transition-transform ${openId === q.id ? 'rotate-180' : ''}`}
                size={18}
              />
            </div>

            <AnimatePresence>
              {openId === q.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-4 space-y-4 border-t border-white/5 pt-4 text-sm">
                    <div>
                      <h4 className="font-semibold text-ink-muted">Detailed answer</h4>
                      <p className="mt-1 whitespace-pre-line">{q.detailed_answer}</p>
                    </div>

                    {q.explanation && (
                      <div>
                        <h4 className="font-semibold text-ink-muted">Why this matters</h4>
                        <p className="mt-1">{q.explanation}</p>
                      </div>
                    )}

                    {q.key_concepts?.length > 0 && (
                      <div className="flex items-start gap-2">
                        <Lightbulb size={16} className="mt-0.5 shrink-0 text-brand-cyan" />
                        <div>
                          <h4 className="font-semibold text-ink-muted">Key concepts</h4>
                          <p className="mt-1 text-ink-muted">{q.key_concepts.join(', ')}</p>
                        </div>
                      </div>
                    )}

                    {q.common_mistakes?.length > 0 && (
                      <div className="flex items-start gap-2">
                        <AlertTriangle size={16} className="mt-0.5 shrink-0 text-orange-400" />
                        <div>
                          <h4 className="font-semibold text-ink-muted">Common mistakes</h4>
                          <ul className="mt-1 list-disc pl-4 text-ink-muted">
                            {q.common_mistakes.map((m) => <li key={m}>{m}</li>)}
                          </ul>
                        </div>
                      </div>
                    )}

                    {q.interview_tips && (
                      <div>
                        <h4 className="font-semibold text-ink-muted">Interview tip</h4>
                        <p className="mt-1">{q.interview_tips}</p>
                      </div>
                    )}

                    {q.resources?.length > 0 && (
                      <div>
                        <h4 className="font-semibold text-ink-muted">Learn more</h4>
                        <div className="mt-2 space-y-2">
                          {q.resources.map((r) => (
                            <a
                              key={r.url}
                              href={r.url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-start gap-2 rounded-lg bg-white/5 p-3 hover:bg-white/10"
                            >
                              <ExternalLink size={14} className="mt-0.5 shrink-0 text-brand-cyan" />
                              <div>
                                <p className="font-medium">{r.title}</p>
                                <p className="text-xs text-ink-muted">{r.description}</p>
                                <p className="text-xs text-brand-cyan">{r.source}</p>
                              </div>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
}
