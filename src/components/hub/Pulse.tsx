import { cn } from '@/lib/utils';
import { useSpotlight } from '@/components/motion/primitives';
import type { PulseMetric } from '@/lib/hubInsights';
import { Odometer } from '@/components/motion/Odometer';
import { Delta } from './Delta';
import { Sparkline } from './Sparkline';

export interface PulseItem {
  key: PulseMetric;
  label: string;
  value: string;
  delta: number | null;
  trend: number[];
}

/** Four headline numbers. The chosen one turns to ink and drives the chart below. */
export function Pulse({ items, selected, onSelect, comparison, className }: { items: PulseItem[]; selected: PulseMetric; onSelect?: (key: PulseMetric) => void; comparison: string | null; className?: string }) {
  return (
    <div role="tablist" aria-label="Headline metrics" className={cn('grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4', className)}>
      {items.map(item => <PulseCard key={item.key} item={item} active={selected === item.key} onSelect={onSelect} comparison={comparison} />)}
    </div>
  );
}

export function PulseCard({ item, active, onSelect, comparison, className }: { item: PulseItem; active: boolean; onSelect?: (key: PulseMetric) => void; comparison: string | null; className?: string }) {
  const { ref, onPointerMove } = useSpotlight<HTMLButtonElement>();
  const tone = active ? 'light' : item.delta === null || Math.abs(item.delta) < 0.05 ? 'neutral' : item.delta > 0 ? 'up' : 'down';
  return (
          <button
            ref={ref}
            onPointerMove={onPointerMove}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect?.(item.key)}
            className={cn(
              'spotlight lift group relative min-w-0 overflow-hidden rounded-2xl p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5',
              active ? 'ink-card sheen' : 'bg-card shadow-card',
              className,
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className={cn('text-[13px] font-medium', active ? 'text-white/70' : 'text-muted-foreground')}>{item.label}</span>
              <Delta value={item.delta} onDark={active} />
            </span>
            <span className="mt-4 flex items-end justify-between gap-3">
              <Odometer value={item.value} className={cn('block min-w-0 text-[24px] font-semibold leading-none tracking-[-0.035em] xl:text-[28px]', active ? 'text-white' : 'text-foreground')} />
              <Sparkline values={item.trend} tone={tone} className="hidden h-9 w-20 shrink-0 sm:block xl:w-24" />
            </span>
            {comparison && <span className={cn('mt-3 block truncate text-xs', active ? 'text-white/45' : 'text-subtle')}>{comparison}</span>}
          </button>
  );
}
