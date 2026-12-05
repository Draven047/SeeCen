import { cn } from '@/lib/utils';
import type { BriefPart } from '@/lib/dailyBrief';

/** The day in two sentences. Numbers read in full ink; the rest recedes. */
export function Brief({ parts, className }: { parts: BriefPart[]; className?: string }) {
  return (
    <p className={cn('max-w-[40ch] text-balance text-[22px] font-medium leading-[1.32] tracking-[-0.02em] text-muted-foreground sm:text-[26px] lg:max-w-[46ch]', className)}>
      {parts.map((part, index) => (
        <span key={index} className={cn(part.strong && 'text-foreground')}>{part.text}</span>
      ))}
    </p>
  );
}
