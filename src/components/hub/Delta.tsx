import { ArrowDownRight, ArrowUpRight } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

/** Change against the previous period, as a soft pill. `invert` marks metrics where down is good. */
export function Delta({ value, invert = false, className, onDark = false }: { value: number | null; invert?: boolean; className?: string; onDark?: boolean }) {
  if (value === null || !Number.isFinite(value)) return <span className={cn('text-xs', onDark ? 'text-white/50' : 'text-subtle', className)}>No earlier data</span>;
  const flat = Math.abs(value) < 0.05;
  const good = invert ? value < 0 : value > 0;
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn(
      'num inline-flex h-[22px] items-center gap-0.5 rounded-full pl-1.5 pr-2 text-[12px] font-semibold',
      flat ? (onDark ? 'bg-white/10 text-white/70' : 'bg-muted text-muted-foreground')
        : good ? (onDark ? 'bg-emerald-400/15 text-emerald-300' : 'bg-success/10 text-success')
        : (onDark ? 'bg-red-400/15 text-red-300' : 'bg-destructive/10 text-destructive'),
      className,
    )}>
      {!flat && <Icon className="h-3.5 w-3.5" weight="bold" aria-hidden="true" />}
      <span className="sr-only">{value >= 0 ? 'Up' : 'Down'} </span>
      {Math.abs(value).toFixed(Math.abs(value) >= 100 ? 0 : 1)}%
    </span>
  );
}
