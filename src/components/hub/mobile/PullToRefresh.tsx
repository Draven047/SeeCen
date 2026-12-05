import { useEffect, useRef, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { ArrowsClockwise } from '@phosphor-icons/react';

const TRIGGER = 76;

/** Pull down from the top of the page to refresh, like a native app. */
export function PullToRefresh({ onRefresh, refreshing, children }: { onRefresh: () => unknown; refreshing: boolean; children: ReactNode }) {
  const pull = useMotionValue(0);
  const start = useRef<number | null>(null);
  const rotate = useTransform(pull, [0, TRIGGER], [0, 270]);
  const opacity = useTransform(pull, [8, TRIGGER * 0.6], [0, 1]);
  const scale = useTransform(pull, [0, TRIGGER], [0.6, 1]);

  useEffect(() => {
    const down = (event: TouchEvent) => { start.current = window.scrollY <= 0 ? event.touches[0].clientY : null; };
    const move = (event: TouchEvent) => {
      if (start.current === null) return;
      const distance = event.touches[0].clientY - start.current;
      if (distance <= 0 || window.scrollY > 0) { pull.set(0); return; }
      pull.set(Math.min(130, distance * 0.5));
    };
    const up = () => {
      if (start.current === null) return;
      start.current = null;
      if (pull.get() >= TRIGGER) {
        if (navigator.vibrate) navigator.vibrate(10);
        animate(pull, 56, { type: 'spring', stiffness: 400, damping: 30 });
        Promise.resolve(onRefresh()).finally(() => window.setTimeout(() => animate(pull, 0, { type: 'spring', stiffness: 300, damping: 30 }), 350));
      } else animate(pull, 0, { type: 'spring', stiffness: 400, damping: 32 });
    };
    window.addEventListener('touchstart', down, { passive: true });
    window.addEventListener('touchmove', move, { passive: true });
    window.addEventListener('touchend', up);
    return () => { window.removeEventListener('touchstart', down); window.removeEventListener('touchmove', move); window.removeEventListener('touchend', up); };
  }, [onRefresh, pull]);

  return (
    <div className="relative">
      <motion.div aria-hidden="true" style={{ opacity, scale, height: pull }} className="pointer-events-none absolute inset-x-0 -top-2 flex items-end justify-center overflow-visible">
        <motion.span style={{ rotate }} className="flex h-9 w-9 items-center justify-center rounded-full bg-card text-foreground shadow-md">
          <ArrowsClockwise className={refreshing ? 'h-[18px] w-[18px] animate-spin' : 'h-[18px] w-[18px]'} weight="bold" />
        </motion.span>
      </motion.div>
      <motion.div style={{ y: pull }}>{children}</motion.div>
    </div>
  );
}
