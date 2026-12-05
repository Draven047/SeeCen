import { cn } from '@/lib/utils';
import type { BriefPart } from '@/lib/dailyBrief';

/** The day in two sentences. Numbers read in full ink; the rest recedes. */
export function Brief({ parts, className }: { parts: BriefPart[]; className?: string }) {
  return (
    <p className={cn('max-w-[40ch] text-balance text-[24px] font-medium leading-[1.28] tracking-[-0.03em] text-subtle sm:text-[30px] lg:max-w-[44ch]', className)}>
      {parts.map((part, index) => (
        <span key={index} className={cn(part.strong && 'text-foreground')}>{part.text}</span>
      ))}
    </p>
  );
}
