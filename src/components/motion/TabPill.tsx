import { useId } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface TabPillItem<T extends string> { key: T; label: string; count?: number }

/** Tabs whose highlight slides between options as a soft pill. */
export function TabPill<T extends string>({ items, value, onChange, label, className }: {
  items: TabPillItem<T>[];
  value: T;
  onChange: (key: T) => void;
  label: string;
  className?: string;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <div role="tablist" aria-label={label} className={cn('inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full bg-muted p-1 scrollbar-none', className)}>
      {items.map(item => {
        const active = item.key === value;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.key)}
            className={cn('relative isolate flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}
          >
            {active && (
              <motion.span
                aria-hidden="true"
                layoutId={`tab-pill-${id}`}
                className="absolute inset-0 -z-10 rounded-full bg-card shadow-[0_1px_2px_hsl(240_10%_10%/0.08),0_0_0_1px_hsl(240_10%_10%/0.04)] dark:bg-white/10"
                transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40 }}
              />
            )}
            {item.label}
            {item.count !== undefined && <span className={cn('num text-xs', active ? 'text-muted-foreground' : 'text-subtle')}>{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
