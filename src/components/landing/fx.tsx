// Small motion pieces for the landing page. Each one stands still when the
// visitor has paused motion or asked their device for less of it.

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useSpring, type MotionStyle, type MotionValue } from 'framer-motion';
import { cn } from '@/lib/utils';

/** Cycles through words in place, each one sliding up out of a soft blur. */
export function WordRoll({ words, still, className, interval = 2200 }: { words: string[]; still: boolean; className?: string; interval?: number }) {
  const [index, setIndex] = useState(words.length - 1);
  const started = useRef(false);
  useEffect(() => {
    if (still) { setIndex(words.length - 1); return; }
    // Start on the first word, roll through, and rest on the last one.
    if (!started.current) { started.current = true; setIndex(0); }
    const id = window.setInterval(() => setIndex(i => (i + 1) % words.length), interval);
    return () => window.clearInterval(id);
  }, [still, words.length, interval]);
  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), '');
  return (
    <span className={cn('relative inline-grid align-baseline', className)}>
      <span className="invisible col-start-1 row-start-1" aria-hidden="true">{longest}</span>
      <span className="sr-only">{words[words.length - 1]}</span>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={words[index]}
          aria-hidden="true"
          className="col-start-1 row-start-1 whitespace-nowrap"
          initial={{ y: '40%', opacity: 0, filter: 'blur(6px)' }}
          animate={{ y: '0%', opacity: 1, filter: 'blur(0px)' }}
          exit={{ y: '-40%', opacity: 0, filter: 'blur(6px)' }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** A wrapper that leans gently toward the pointer, then springs back. */
export function Magnetic({ children, still, strength = 0.28, className }: { children: ReactNode; still: boolean; strength?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 18, mass: 0.4 });
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 18, mass: 0.4 });
  const move = (event: React.PointerEvent) => {
    if (still || event.pointerType !== 'mouse' || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    x.set((event.clientX - box.left - box.width / 2) * strength);
    y.set((event.clientY - box.top - box.height / 2) * strength);
  };
  const reset = () => { x.set(0); y.set(0); };
  return (
    <motion.span ref={ref} onPointerMove={move} onPointerLeave={reset} style={{ x, y, display: 'inline-flex' } as MotionStyle} className={className}>
      {children}
    </motion.span>
  );
}

/** Content that rises out of a blur the first time it scrolls into view. */
export function Reveal({ children, still, delay = 0, className, as = 'div' }: { children: ReactNode; still: boolean; delay?: number; className?: string; as?: 'div' | 'li' | 'section' }) {
  const Tag = motion[as];
  if (still) { const Plain = as; return <Plain className={className}>{children}</Plain>; }
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: 28, filter: 'blur(8px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </Tag>
  );
}

/** An endless, edge-faded strip. Duplicated once so the loop never shows a seam. */
export function Marquee({ children, still, className, speed = 38 }: { children: ReactNode; still: boolean; className?: string; speed?: number }) {
  return (
    <div className={cn('lp-marquee', className)} data-still={still || undefined}>
      <div className="lp-marquee-track" style={{ animationDuration: `${speed}s` }}>
        <div className="lp-marquee-set">{children}</div>
        <div className="lp-marquee-set" aria-hidden="true">{children}</div>
      </div>
    </div>
  );
}

/**
 * Text whose weight travels from hairline to bold, the way a type specimen
 * walks through its styles. `progress` (0–1) drives it; on load it sweeps in.
 */
export function WeightText({ children, from = 120, to = 700, progress, className, still }: {
  children: string; from?: number; to?: number; progress?: MotionValue<number>; className?: string; still: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const intro = useMotionValue(still ? 1 : 0);
  useEffect(() => {
    if (still) { intro.set(1); return; }
    const controls = animate(intro, 1, { duration: 1.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [still, intro]);
  useEffect(() => {
    const apply = () => {
      const p = still ? 1 : intro.get() * (progress ? progress.get() : 1);
      if (ref.current) ref.current.style.fontWeight = String(Math.round(from + (to - from) * p));
    };
    apply();
    const offIntro = intro.on('change', apply);
    const offProgress = progress?.on('change', apply);
    return () => { offIntro(); offProgress?.(); };
  }, [from, to, progress, intro, still]);
  return <span ref={ref} className={className} style={{ fontWeight: still ? to : from }}>{children}</span>;
}

/** A column that scrolls its content upward (or downward) forever. */
export function Column({ children, still, speed = 40, reverse = false, className }: { children: ReactNode; still: boolean; speed?: number; reverse?: boolean; className?: string }) {
  return (
    <div className={cn('lp-col', className)} data-still={still || undefined}>
      <div className="lp-col-track" style={{ animationDuration: `${speed}s`, animationDirection: reverse ? 'reverse' : 'normal' }}>
        <div className="lp-col-set">{children}</div>
        <div className="lp-col-set" aria-hidden="true">{children}</div>
      </div>
    </div>
  );
}
