import { Link } from 'react-router-dom';
import { Boxes, ChevronRight, IndianRupee, Loader2, MessageCircle, Package, RotateCcw, Scale, ShieldAlert, TriangleAlert, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import type { TaskKind, WorkTask } from '@/lib/workQueue';

const KIND_ICON: Record<TaskKind, LucideIcon> = {
  dispatch: Package, ndr: TriangleAlert, cod_confirm: ShieldAlert, cod_late: IndianRupee,
  dispute: Scale, stock: Boxes, return: RotateCcw,
};
const KIND_LABEL: Record<TaskKind, string> = {
  dispatch: 'Dispatch', ndr: 'Failed delivery', cod_confirm: 'COD check', cod_late: 'Late cash',
  dispute: 'Dispute', stock: 'Stock', return: 'Return',
};

export interface QueueRowProps {
  task: WorkTask;
  busy?: boolean;
  onAction?: (task: WorkTask) => void;
  /** A WhatsApp link for a second, lighter action (failed deliveries). */
  messageHref?: string | null;
  /** Renders plain text instead of links and buttons, for showcases. */
  inert?: boolean;
}

export function QueueRow({ task, busy, onAction, messageHref, inert }: QueueRowProps) {
  const Icon = KIND_ICON[task.kind];
  const tone = task.severity === 'critical' ? 'text-destructive' : task.severity === 'warning' ? 'text-warning' : 'text-muted-foreground';
  const Title = inert ? 'span' : Link;
  const titleProps = inert ? {} : { to: task.href };
  const isLink = task.action.type === 'link';

  return (
    <li className="group relative grid grid-cols-[20px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 transition-colors hover:bg-muted/50 sm:grid-cols-[20px_minmax(0,1fr)_auto_auto] sm:gap-x-4 sm:px-5">
      <Icon className={cn('h-4 w-4', tone)} strokeWidth={1.7} aria-hidden="true" />
      <div className="min-w-0">
        <p className="flex min-w-0 items-baseline gap-2">
          {task.ref && <span className="shrink-0 font-mono text-[12.5px] text-muted-foreground">{task.ref}</span>}
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          <Title {...(titleProps as any)} className={cn('truncate text-[14px] font-medium text-foreground', !inert && 'rounded-sm after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring')}>
            {task.title}
          </Title>
        </p>
        <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
          <span className="sr-only">{KIND_LABEL[task.kind]}: </span>{task.reason}
          {task.due && <span className="hidden sm:inline"><span aria-hidden="true" className="mx-1.5 text-border-strong">·</span><span className={cn('font-medium', tone)}>{task.due}</span></span>}
        </p>
        {/* On a phone the deadline gets its own line so it is never cut off. */}
        {task.due && <p className={cn('mt-0.5 truncate text-[13px] font-medium sm:hidden', tone)}>{task.due}</p>}
      </div>
      <p className="num self-start pt-0.5 text-right text-[14px] font-medium text-foreground sm:self-center sm:pt-0">
        {task.amount ? formatCurrency(task.amount) : <span className="sr-only">No amount</span>}
      </p>
      <div className="relative z-10 col-span-3 col-start-2 flex items-center gap-1.5 sm:col-span-1 sm:col-start-auto sm:justify-end">
        {messageHref && !inert && (
          <Button asChild variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-muted hover:text-foreground">
            <a href={messageHref} target="_blank" rel="noopener noreferrer" aria-label={`Message ${task.title} on WhatsApp`}><MessageCircle strokeWidth={1.7} /></a>
          </Button>
        )}
        {inert ? (
          <span className="inline-flex h-8 items-center rounded-md border border-border bg-card px-3 text-[13px] font-medium text-foreground">{task.action.label}</span>
        ) : isLink ? (
          <Button asChild variant="outline" size="sm" className="h-8 px-3 text-[13px] shadow-none">
            <Link to={task.href}>{task.action.label}</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled={busy} onClick={() => onAction?.(task)} className="h-8 min-w-[92px] px-3 text-[13px] shadow-none">
            {busy ? <Loader2 className="animate-spin" aria-label="Saving" /> : task.action.label}
          </Button>
        )}
        <ChevronRight className="hidden h-4 w-4 text-subtle transition-transform group-hover:translate-x-0.5 sm:block" strokeWidth={1.6} aria-hidden="true" />
      </div>
    </li>
  );
}
