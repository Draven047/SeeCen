import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';
import { IconCheck, IconSpinner } from '@/components/icons';
import { cn } from '@/lib/utils';

type Phase = 'idle' | 'busy' | 'done';

/**
 * A button that morphs from its label to a spinner to a tick, so a seller
 * sees each action land without reading a toast.
 */
export function ActionButton({ children, onRun, disabled, className, variant = 'outline' }: {
  children: ReactNode;
  onRun: () => Promise<boolean | void>;
  disabled?: boolean;
  className?: string;
  variant?: 'outline' | 'ink';
}) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>('idle');
  useEffect(() => {
    if (phase !== 'done') return;
    const id = window.setTimeout(() => setPhase('idle'), 1400);
    return () => window.clearTimeout(id);
  }, [phase]);

  const run = async () => {
    if (phase !== 'idle') return;
    setPhase('busy');
    const ok = await onRun();
    setPhase(ok === false ? 'idle' : 'done');
  };

  const fade: HTMLMotionProps<'span'> = reduced ? { initial: false, animate: { opacity: 1 }, exit: { opacity: 0 } } : {
    initial: { opacity: 0, y: 8, filter: 'blur(4px)' },
    animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
    exit: { opacity: 0, y: -8, filter: 'blur(4px)' },
    transition: { duration: 0.22, ease: [0.16, 1, 0.3, 1] as const },
  };

  return (
    <motion.button
      type="button"
      layout={!reduced}
      onClick={run}
      disabled={disabled || phase === 'busy'}
      aria-live="polite"
      className={cn(
        'relative inline-flex h-8 min-w-[40px] items-center justify-center overflow-hidden rounded-full px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default',
        variant === 'ink'
          ? 'bg-primary text-primary-foreground hover:bg-primary/90'
          : 'bg-card text-foreground shadow-[0_0_0_1px_hsl(var(--border)),0_1px_2px_hsl(240_10%_10%/0.05)] hover:bg-raised',
        phase === 'done' && 'bg-success text-success-foreground shadow-none hover:bg-success',
        className,
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {phase === 'busy' ? (
          <motion.span key="busy" {...fade} className="inline-flex"><IconSpinner className="h-4 w-4 animate-spin" weight="bold" aria-label="Saving" /></motion.span>
        ) : phase === 'done' ? (
          <motion.span key="done" {...fade} className="inline-flex items-center gap-1"><IconCheck className="h-4 w-4" weight="bold" />Done</motion.span>
        ) : (
          <motion.span key="idle" {...fade} className="inline-flex items-center gap-1.5 whitespace-nowrap">{children}</motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
