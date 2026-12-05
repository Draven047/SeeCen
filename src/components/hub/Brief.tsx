import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { BriefPart } from '@/lib/dailyBrief';
import { EASE_OUT } from '@/components/motion/primitives';

/** The day in two sentences. Each phrase surfaces in turn; numbers read in full ink. */
export function Brief({ parts, className }: { parts: BriefPart[]; className?: string }) {
  return (
    <p className={cn('max-w-[40ch] text-balance text-[24px] font-medium leading-[1.28] tracking-[-0.03em] text-subtle sm:text-[30px] lg:max-w-[44ch]', className)}>
      {parts.map((part, index) => (
        <motion.span
          key={`${index}-${part.text}`}
          className={cn(part.strong && 'text-foreground')}
          initial={{ opacity: 0, filter: 'blur(8px)' }}
          animate={{ opacity: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.7, delay: 0.1 + index * 0.045, ease: EASE_OUT }}
        >
          {part.text}
        </motion.span>
      ))}
    </p>
  );
}
