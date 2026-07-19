import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FileText, MessagesSquare, Mic, BarChart3, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Waveform } from '@/components/Waveform';
import { AvatarInterviewer } from '@/components/AvatarInterviewer';

const steps = [
  { icon: FileText, title: 'Upload your resume', copy: 'PDF or DOCX. We read it end to end — skills, projects, experience, education.' },
  { icon: Sparkles, title: 'Get tailored questions', copy: 'Technical, behavioral, project-deep-dive, and system design questions, matched to what you actually built.' },
  { icon: Mic, title: 'Practice out loud', copy: 'Talk to an AI interviewer over voice. Real questions, real follow-ups, real pressure.' },
  { icon: BarChart3, title: 'See exactly what to fix', copy: 'Grammar corrections, filler-word counts, and a scored report with a concrete improvement plan.' },
];

const features = [
  { icon: FileText, title: 'Resume-aware, not generic', copy: 'Every question is grounded in your resume — no recycled question banks.' },
  { icon: MessagesSquare, title: 'Trusted resources, linked', copy: 'Each answer links out to MDN, official docs, or GeeksforGeeks for the topics you should go deeper on.' },
  { icon: Mic, title: 'Voice-first practice', copy: 'Speak your answers. We transcribe live and score fluency, not just content.' },
  { icon: ShieldCheck, title: 'Your data stays yours', copy: 'Resumes and transcripts are private to your account, enforced at the database level.' },
];

export default function Landing() {
  return (
    <div className="space-y-28 pb-20">
      {/* Hero */}
      <section className="grid items-center gap-12 pt-10 md:grid-cols-2 md:pt-16">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-ink-muted">
            <Waveform bars={3} /> AI mock interviews, scored in real time
          </div>
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
            Practice. Improve.
            <br />
            <span className="bg-brand-gradient bg-clip-text text-transparent">Crack your dream interview.</span>
          </h1>
          <p className="mt-5 max-w-md text-ink-muted">
            Upload your resume, get interview questions built from your actual experience, then
            practice out loud with an AI interviewer that scores your grammar, fluency, and
            answer accuracy — and tells you exactly what to fix.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link to="/signup">Start practicing free</Link>
            </Button>
            <Button size="lg" variant="secondary" asChild>
              <Link to="/login">I have an account</Link>
            </Button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="relative flex justify-center"
        >
          <div className="card w-full max-w-sm">
            <div className="flex justify-center py-4">
              <AvatarInterviewer avatar="female" speaking className="h-40 w-40" />
            </div>
            <p className="text-center font-display text-sm text-ink-muted">
              "Tell me about a time you debugged a production issue under pressure."
            </p>
            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-ink-muted">
              <Waveform active bars={4} /> listening…
            </div>
          </div>
        </motion.div>
      </section>

      {/* How it works — order genuinely matters here, so numbering is meaningful */}
      <section>
        <h2 className="font-display text-2xl font-semibold">How it works</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-4">
          {steps.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              className="card"
            >
              <span className="font-mono text-xs text-brand-cyan">0{i + 1}</span>
              <s.icon className="my-3 text-brand-purple" size={22} />
              <h3 className="font-display text-base font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{s.copy}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section>
        <h2 className="font-display text-2xl font-semibold">Why it actually helps</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {features.map((f) => (
            <div key={f.title} className="card flex gap-4">
              <f.icon className="mt-1 shrink-0 text-brand-cyan" size={24} />
              <div>
                <h3 className="font-display text-base font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-ink-muted">{f.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="card bg-brand-gradient-soft text-center">
        <h2 className="font-display text-2xl font-semibold">Ready for your next interview?</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
          It takes less than two minutes to upload your resume and get your first set of
          tailored questions.
        </p>
        <Button size="lg" className="mt-6" asChild>
          <Link to="/signup">Get started — it's free</Link>
        </Button>
      </section>
    </div>
  );
}
