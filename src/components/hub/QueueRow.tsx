import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { EASE_OUT } from '@/components/motion/primitives';
import {
  ArrowUUpLeft, CaretRight, CurrencyInr, Package, Scales, ShieldWarning, Stack, WarningDiamond, WhatsappLogo, type Icon,
} from '@phosphor-icons/react';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import { ActionButton } from '@/components/motion/ActionButton';
import type { TaskKind, WorkTask } from '@/lib/workQueue';

const KIND_ICON: Record<TaskKind, Icon> = {
  dispatch: Package, ndr: WarningDiamond, cod_confirm: ShieldWarning, cod_late: CurrencyInr,
  dispute: Scales, stock: Stack, return: ArrowUUpLeft,
};
const KIND_LABEL: Record<TaskKind, string> = {
  dispatch: 'Dispatch', ndr: 'Failed delivery', cod_confirm: 'COD check', cod_late: 'Late cash',
  dispute: 'Dispute', stock: 'Stock', return: 'Return',
};
const TILE = {
  critical: 'bg-destructive/10 text-destructive',
  warning: 'bg-warning/10 text-warning',
  normal: 'bg-muted text-foreground',
};
const DUE = { critical: 'text-destructive', warning: 'text-warning', normal: 'text-muted-foreground' };

export interface QueueRowProps {
  task: WorkTask;
  busy?: boolean;
  /** Resolves true when the action saved. */
  onAction?: (task: WorkTask) => Promise<boolean | void> | void;
  messageHref?: string | null;
  /** Renders plain text instead of links and buttons, for showcases. */
  inert?: boolean;
}

export function QueueRow({ task, onAction, messageHref, inert }: QueueRowProps) {
  const Icon = KIND_ICON[task.kind];
  const Title = inert ? 'span' : Link;
  const titleProps = inert ? {} : { to: task.href };
  const isLink = task.action.type === 'link';

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40, height: 0, paddingTop: 0, paddingBottom: 0, transition: { duration: 0.35, ease: EASE_OUT } }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
      data-severity={task.severity}
      className="queue-row group relative grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2.5 overflow-hidden px-4 py-3.5 transition-colors hover:bg-raised sm:grid-cols-[40px_minmax(0,1fr)_auto_auto] sm:gap-x-4 sm:px-5"
    >
      <span className={cn('row-icon flex h-10 w-10 items-center justify-center rounded-xl', TILE[task.severity])}>
        <Icon className="h-5 w-5" weight="duotone" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="flex min-w-0 items-baseline gap-2">
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          <Title {...(titleProps as any)} className={cn('truncate text-[14.5px] font-medium tracking-[-0.01em] text-foreground', !inert && 'rounded-sm after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring')}>
            {task.title}
          </Title>
          {task.ref && <span className="shrink-0 font-mono text-[12px] text-subtle">{task.ref}</span>}
        </p>
        <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
          <span className="sr-only">{KIND_LABEL[task.kind]}: </span>{task.reason}
          {task.due && <span className="hidden sm:inline"><span aria-hidden="true" className="mx-1.5 text-border-strong">·</span><span className={cn('font-medium', DUE[task.severity])}>{task.due}</span></span>}
        </p>
        {task.due && <p className={cn('mt-0.5 truncate text-[13px] font-medium sm:hidden', DUE[task.severity])}>{task.due}</p>}
      </div>
      <p className="num self-start pt-0.5 text-right text-[14.5px] font-semibold tracking-[-0.01em] text-foreground sm:self-center sm:pt-0">
        {task.amount ? formatCurrency(task.amount) : <span className="sr-only">No amount</span>}
      </p>
      <div className="relative z-10 col-span-3 col-start-2 flex items-center gap-1.5 sm:col-span-1 sm:col-start-auto sm:justify-end">
        {messageHref && !inert && (
          <a href={messageHref} target="_blank" rel="noopener noreferrer" aria-label={`Message ${task.title} on WhatsApp`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-success/10 hover:text-success focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <WhatsappLogo className="h-[18px] w-[18px]" weight="duotone" />
          </a>
        )}
        {inert ? (
          <span className={cn('inline-flex h-8 items-center rounded-full px-3.5 text-[13px] font-medium', task.severity === 'critical' ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground shadow-[0_0_0_1px_hsl(var(--border))]')}>{task.action.label}</span>
        ) : isLink ? (
          <Link to={task.href} className="inline-flex h-8 items-center rounded-full bg-card px-3.5 text-[13px] font-medium text-foreground shadow-[0_0_0_1px_hsl(var(--border)),0_1px_2px_hsl(240_10%_10%/0.05)] transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{task.action.label}</Link>
        ) : (
          <ActionButton variant={task.severity === 'critical' ? 'ink' : 'outline'} onRun={async () => (await onAction?.(task)) as boolean | void}>{task.action.label}</ActionButton>
        )}
        <CaretRight className="hidden h-4 w-4 text-subtle transition-transform duration-300 group-hover:translate-x-1 group-hover:text-foreground sm:block" weight="bold" aria-hidden="true" />
      </div>
    </motion.li>
  );
}
