import { useMemo, useState } from 'react';
import { CircleCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TASK_GROUPS, type TaskGroup, type WorkTask } from '@/lib/workQueue';
import { QueueRow } from './QueueRow';

type Filter = 'all' | TaskGroup;

export interface TodayQueueProps {
  tasks: WorkTask[];
  busyId?: string | null;
  onAction?: (task: WorkTask) => void;
  messageHref?: (task: WorkTask) => string | null;
  /** A quiet line under the list, e.g. how many orders are on schedule. */
  footnote?: string | null;
  inert?: boolean;
  /** Cap the visible rows; the rest sit behind "Show all". */
  limit?: number;
  className?: string;
}

/** One ranked list of everything that needs a decision, across every kind of work. */
export function TodayQueue({ tasks, busyId, onAction, messageHref, footnote, inert, limit = 8, className }: TodayQueueProps) {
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
    <section aria-labelledby="today-queue" className={cn('min-w-0 overflow-hidden rounded-xl border border-border bg-card', className)}>
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-border px-4 pt-4 sm:px-5">
        <div className="pb-3">
          <h2 id="today-queue" className="text-[15px] font-semibold text-foreground">Today</h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {tasks.length === 0 ? 'Nothing is waiting on you' : `${tasks.length} thing${tasks.length === 1 ? '' : 's'} to act on, most urgent first`}
          </p>
        </div>
        {tasks.length > 0 && (
          <div role="tablist" aria-label="Filter the queue" className="-mb-px flex gap-4 overflow-x-auto scrollbar-none">
            {tabs.map(tab => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active === tab.key}
                onClick={() => { setFilter(tab.key); setExpanded(false); }}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 border-b-2 pb-3 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active === tab.key ? 'border-foreground font-medium text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                )}
              >
                {tab.label}<span className="num text-subtle">{counts[tab.key]}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      {tasks.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-14 text-center">
          <CircleCheck className="h-6 w-6 text-success" strokeWidth={1.5} aria-hidden="true" />
          <p className="mt-3 text-[15px] font-medium text-foreground">All clear</p>
          <p className="mt-1 max-w-xs text-[13px] text-muted-foreground">Orders are on schedule, deliveries are moving and cash is arriving on time. New work appears here the moment it needs you.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {shown.map(task => (
            <QueueRow key={task.id} task={task} busy={busyId === task.id} onAction={onAction} messageHref={task.kind === 'ndr' ? messageHref?.(task) : null} inert={inert} />
          ))}
        </ul>
      )}

      {(visible.length > limit || footnote) && tasks.length > 0 && (
        <footer className="flex items-center justify-between gap-4 border-t border-border px-4 py-2.5 text-[13px] sm:px-5">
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
