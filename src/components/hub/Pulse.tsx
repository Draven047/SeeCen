import { cn } from '@/lib/utils';
import type { PulseMetric } from '@/lib/hubInsights';
import { Delta } from './Delta';
import { Sparkline } from './Sparkline';

export interface PulseItem {
  key: PulseMetric;
  label: string;
  value: string;
  delta: number | null;
  trend: number[];
}

/** Four headline numbers. Choosing one changes what the chart below plots. */
export function Pulse({ items, selected, onSelect, comparison, className }: { items: PulseItem[]; selected: PulseMetric; onSelect?: (key: PulseMetric) => void; comparison: string | null; className?: string }) {
  return (
    <div role="tablist" aria-label="Headline metrics" className={cn('grid grid-cols-2 overflow-hidden rounded-xl border border-border bg-card lg:grid-cols-4', className)}>
      {items.map((item, index) => {
        const active = selected === item.key;
        const tone = item.delta === null || Math.abs(item.delta) < 0.05 ? 'neutral' : item.delta > 0 ? 'up' : 'down';
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect?.(item.key)}
            className={cn(
              'group relative min-w-0 border-border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:p-5',
              index % 2 === 1 && 'border-l', index >= 2 && 'border-t lg:border-t-0', index >= 1 && 'lg:border-l',
              active ? 'bg-card' : 'bg-card hover:bg-muted/40',
            )}
          >
            <span aria-hidden="true" className={cn('absolute inset-x-0 top-0 h-0.5 transition-colors', active ? 'bg-primary' : 'bg-transparent')} />
            <span className="block text-[13px] text-muted-foreground">{item.label}</span>
            <span className="mt-2 flex items-end justify-between gap-3">
              <span className="num block truncate text-[24px] font-semibold leading-none tracking-[-0.03em] text-foreground sm:text-[26px]">{item.value}</span>
              <Sparkline values={item.trend} tone={tone} className="hidden shrink-0 sm:block" />
            </span>
            <span className="mt-2.5 flex items-center gap-1.5">
              <Delta value={item.delta} />
              {comparison && item.delta !== null && <span className="truncate text-xs text-subtle">{comparison}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}
