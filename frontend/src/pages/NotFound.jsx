import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Waveform } from '@/components/Waveform';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <Waveform />
      <h1 className="font-display text-3xl font-semibold">404</h1>
      <p className="text-ink-muted">This page didn't make the cut. Let's get you back on track.</p>
      <Button asChild><Link to="/">Back to home</Link></Button>
    </div>
  );
}
