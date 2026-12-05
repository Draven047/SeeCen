import { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { EASE_OUT } from '@/components/motion/primitives';

/**
 * The shell stays put; only the page settles in. Enter-only, so navigating
 * never waits on an exit animation. Only opacity and position animate, and
 * both end at their natural values, so nothing inside is re-anchored.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <motion.div key={pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE_OUT }}>
      {children}
    </motion.div>
  );
}
