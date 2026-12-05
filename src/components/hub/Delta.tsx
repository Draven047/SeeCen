import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** Change against the previous period. `invert` marks metrics where down is good. */
export function Delta({ value, invert = false, className }: { value: number | null; invert?: boolean; className?: string }) {
  if (value === null || !Number.isFinite(value)) return <span className={cn('text-xs text-subtle', className)}>No earlier data</span>;
  const flat = Math.abs(value) < 0.05;
  const good = invert ? value < 0 : value > 0;
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn('num inline-flex items-center gap-0.5 text-xs font-medium', flat ? 'text-muted-foreground' : good ? 'text-success' : 'text-destructive', className)}>
      {!flat && <Icon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />}
      <span className="sr-only">{value >= 0 ? 'Up' : 'Down'} </span>
      {Math.abs(value).toFixed(Math.abs(value) >= 100 ? 0 : 1)}%
    </span>
  );
}
