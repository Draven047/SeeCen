// The workspace's motion vocabulary. Every piece honours the device's
// reduced-motion setting through <MotionConfig reducedMotion="user"> in App.

import { useRef, type ReactNode, type PointerEvent } from 'react';
import { motion, type Variants } from 'framer-motion';
import { cn } from '@/lib/utils';

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const SPRING = { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 } as const;

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 14, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.6, ease: EASE_OUT } },
};

/** Children marked <Rise> enter one after another. */
export function Stagger({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'ul' | 'header' }) {
  const Tag = motion[as];
  return <Tag className={className} variants={container} initial="hidden" animate="show">{children}</Tag>;
}

export function Rise({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'li' | 'header' | 'p' }) {
  const Tag = motion[as];
  return <Tag className={className} variants={item}>{children}</Tag>;
}

/** Rises into place the first time it scrolls into view. */
export function InView({ children, className, delay = 0, as = 'div' }: { children: ReactNode; className?: string; delay?: number; as?: 'div' | 'section' }) {
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.7, delay, ease: EASE_OUT }}
    >
      {children}
    </Tag>
  );
}

/** Tracks the pointer so `.spotlight` surfaces can light up where the cursor is. */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const onPointerMove = (event: PointerEvent<T>) => {
    const node = ref.current;
    if (!node || event.pointerType !== 'mouse') return;
    const box = node.getBoundingClientRect();
    node.style.setProperty('--mx', `${event.clientX - box.left}px`);
    node.style.setProperty('--my', `${event.clientY - box.top}px`);
  };
  return { ref, onPointerMove };
}

/** A surface that lifts on hover, presses on click and glows under the cursor. */
export function Spotlight({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' }) {
  const { ref, onPointerMove } = useSpotlight<HTMLDivElement>();
  const Tag = as;
  return <Tag ref={ref} onPointerMove={onPointerMove} className={cn('spotlight', className)}>{children}</Tag>;
}
