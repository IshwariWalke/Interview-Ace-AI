import { cn } from '@/lib/utils';

/**
 * The app's signature visual motif: a small voice waveform rendered as bars.
 * `active` drives the pulsing animation (e.g. while the mic is recording);
 * otherwise it sits static as a brand mark.
 */
export function Waveform({ active = false, bars = 5, className, barClassName }) {
  const delays = ['0s', '0.12s', '0.24s', '0.36s', '0.48s'];
  return (
    <div className={cn('flex items-end gap-[3px] h-5', className)} aria-hidden="true">
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={cn(
            'w-[3px] rounded-full bg-brand-gradient origin-bottom',
            active ? 'animate-pulseWave' : 'h-1.5',
            barClassName
          )}
          style={active ? { height: '100%', animationDelay: delays[i % delays.length] } : undefined}
        />
      ))}
    </div>
  );
}
