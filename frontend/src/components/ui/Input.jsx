import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

export const Input = forwardRef(({ className, type = 'text', ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'w-full rounded-lg bg-white/5 border border-white/10 px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand-purple outline-none transition-colors',
      className
    )}
    {...props}
  />
));
Input.displayName = 'Input';
