import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/**
 * A stylized, original SVG "video call" avatar for the AI interviewer.
 * Not a photorealistic face (keeps things fast, license-free, and consistent
 * with the brand gradient) — it pulses gently while the AI is "speaking".
 */
export function AvatarInterviewer({ avatar = 'female', speaking = false, className }) {
  const primary = avatar === 'male' ? '#4F46E5' : '#9333EA';
  const secondary = avatar === 'male' ? '#22D3EE' : '#C084FC';

  return (
    <div className={cn('relative flex items-center justify-center', className)}>
      <motion.div
        className="absolute inset-0 rounded-full blur-2xl opacity-40"
        style={{ background: `linear-gradient(135deg, ${primary}, ${secondary})` }}
        animate={speaking ? { scale: [1, 1.15, 1] } : { scale: 1 }}
        transition={{ duration: 1.2, repeat: speaking ? Infinity : 0 }}
      />
      <svg viewBox="0 0 200 200" className="relative h-full w-full max-w-[220px]">
        <defs>
          <linearGradient id={`grad-${avatar}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={primary} />
            <stop offset="100%" stopColor={secondary} />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="92" fill={`url(#grad-${avatar})`} opacity="0.15" />
        <circle cx="100" cy="82" r="34" fill={`url(#grad-${avatar})`} />
        <path
          d="M45 168c6-34 30-52 55-52s49 18 55 52"
          fill="none"
          stroke={`url(#grad-${avatar})`}
          strokeWidth="14"
          strokeLinecap="round"
        />
        <motion.circle
          cx="100"
          cy="100"
          r="96"
          fill="none"
          stroke={secondary}
          strokeWidth="2"
          strokeDasharray="6 10"
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          style={{ transformOrigin: '100px 100px' }}
        />
      </svg>
      {speaking && (
        <span className="absolute bottom-2 rounded-full bg-black/40 px-3 py-1 text-xs text-white backdrop-blur-sm">
          Speaking…
        </span>
      )}
    </div>
  );
}
