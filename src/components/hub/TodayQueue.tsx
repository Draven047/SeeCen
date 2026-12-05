import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle } from '@phosphor-icons/react';
import { TabPill } from '@/components/motion/TabPill';
import { cn } from '@/lib/utils';
import { TASK_GROUPS, type TaskGroup, type WorkTask } from '@/lib/workQueue';
import { QueueRow } from './QueueRow';

type Filter = 'all' | TaskGroup;

export interface TodayQueueProps {
  tasks: WorkTask[];
  onAction?: (task: WorkTask) => Promise<boolean | void> | void;
  messageHref?: (task: WorkTask) => string | null;
  /** A quiet line under the list, e.g. how many orders are on schedule. */
  footnote?: string | null;
  inert?: boolean;
  /** Cap the visible rows; the rest sit behind "Show all". */
  limit?: number;
  className?: string;
}

/** One ranked list of everything that needs a decision, across every kind of work. */
export function TodayQueue({ tasks, onAction, messageHref, footnote, inert, limit = 8, className }: TodayQueueProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [expanded, setExpanded] = useState(false);
  const counts = useMemo(() => {
    const map: Record<Filter, number> = { all: tasks.length, dispatch: 0, deliveries: 0, cash: 0, stock: 0 };
    tasks.forEach(task => { map[task.group] += 1; });
    return map;
  }, [tasks]);
  const tabs: { key: Filter; label: string }[] = [{ key: 'all', label: 'All' }, ...TASK_GROUPS.filter(group => counts[group.key] > 0)];
  const active: Filter = filter !== 'all' && counts[filter] === 0 ? 'all' : filter;
  const visible = active === 'all' ? tasks : tasks.filter(task => task.group === active);
  const shown = expanded ? visible : visible.slice(0, limit);

  return (
    <section aria-labelledby="today-queue" className={cn('surface min-w-0 overflow-hidden', className)}>
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
        <div>
          <h2 id="today-queue" className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.02em] text-foreground">
            Today{tasks.length > 0 && <motion.span key={tasks.length} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 22 }} className="num flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-2 text-[12px] font-semibold text-primary-foreground">{tasks.length}</motion.span>}
          </h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {tasks.length === 0 ? 'Nothing is waiting on you' : 'Most urgent first. Act right here.'}
          </p>
        </div>
        {tasks.length > 0 && (
          <TabPill<Filter>
            label="Filter the queue"
            value={active}
            onChange={key => { setFilter(key); setExpanded(false); }}
            items={tabs.map(tab => ({ key: tab.key, label: tab.label, count: counts[tab.key] }))}
          />
        )}
      </header>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success/10"><CheckCircle className="h-6 w-6 text-success" weight="duotone" aria-hidden="true" /></span>
          <p className="mt-3 text-[15px] font-medium text-foreground">All clear</p>
          <p className="mt-1 max-w-xs text-[13px] text-muted-foreground">Orders are on schedule, deliveries are moving and cash is arriving on time. New work appears here the moment it needs you.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map(task => (
              <QueueRow key={task.id} task={task} onAction={onAction} messageHref={task.kind === 'ndr' ? messageHref?.(task) : null} inert={inert} />
            ))}
          </AnimatePresence>
        </ul>
      )}

      {(visible.length > limit || footnote) && tasks.length > 0 && (
        <footer className="flex items-center justify-between gap-4 border-t border-border bg-raised px-4 py-3 text-[13px] sm:px-5">
          <span className="text-muted-foreground">{footnote}</span>
          {visible.length > limit && !inert && (
            <button type="button" onClick={() => setExpanded(value => !value)} className="font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {expanded ? 'Show fewer' : `Show all ${visible.length}`}
            </button>
          )}
        </footer>
      )}
    </section>
  );
}
