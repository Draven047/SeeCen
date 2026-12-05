import { Link } from 'react-router-dom';
import { ArrowUpRight, WhatsappLogo } from '@phosphor-icons/react';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from '@/components/ui/drawer';
import { ActionButton } from '@/components/motion/ActionButton';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import type { WorkTask } from '@/lib/workQueue';
import { DUE, KIND_ICON, TILE } from './SwipeTask';

const KIND_LABEL = { dispatch: 'Dispatch', ndr: 'Failed delivery', cod_confirm: 'Confirm before shipping', cod_late: 'Late COD remittance', dispute: 'Courier dispute', stock: 'Low stock', return: 'Return request' } as const;

/** Everything about one task, with its actions within thumb's reach. */
export function TaskSheet({ task, onClose, onRun, messageHref }: { task: WorkTask | null; onClose: () => void; onRun: (task: WorkTask) => Promise<boolean | void>; messageHref: (task: WorkTask) => string | null }) {
  const Icon = task ? KIND_ICON[task.kind] : null;
  const message = task && task.kind === 'ndr' ? messageHref(task) : null;
  return (
    <Drawer open={!!task} onOpenChange={open => { if (!open) onClose(); }} shouldScaleBackground={false}>
      <DrawerContent>
        {task && Icon && (
          <div className="px-5 pb-5 pt-4">
            <div className="flex items-start gap-3.5">
              <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl', TILE[task.severity])}><Icon className="h-6 w-6" weight="duotone" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium uppercase tracking-[0.06em] text-subtle">{KIND_LABEL[task.kind]}</p>
                <DrawerTitle className="mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-foreground">{task.title}</DrawerTitle>
                {task.ref && <p className="font-mono text-[12.5px] text-muted-foreground">{task.ref}</p>}
              </div>
            </div>
            <DrawerDescription className="mt-4 text-[15px] leading-relaxed text-muted-foreground">{task.reason}</DrawerDescription>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-muted p-3.5">
                <p className="text-xs text-muted-foreground">Amount</p>
                <p className="num mt-1 text-[20px] font-semibold tracking-[-0.02em] text-foreground">{task.amount ? formatCurrency(task.amount) : '—'}</p>
              </div>
              <div className="rounded-2xl bg-muted p-3.5">
                <p className="text-xs text-muted-foreground">Timing</p>
                {task.due ? <p className={cn('mt-1.5 inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-semibold', DUE[task.severity])}>{task.due}</p> : <p className="mt-1 text-[15px] text-foreground">No deadline</p>}
              </div>
            </div>
            <div className="mt-5 grid gap-2">
              {task.action.type === 'link' ? (
                <Link to={task.href} onClick={onClose} className="press flex h-[52px] items-center justify-center rounded-full bg-primary text-[15px] font-semibold text-primary-foreground">{task.action.label}</Link>
              ) : (
                <ActionButton variant="ink" className="h-[52px] w-full text-[15px] font-semibold" onRun={async () => { const ok = await onRun(task); if (ok !== false) window.setTimeout(onClose, 650); return ok; }}>{task.action.label}</ActionButton>
              )}
              <div className="grid grid-cols-2 gap-2">
                {message ? (
                  <a href={message} target="_blank" rel="noopener noreferrer" className="press flex h-12 items-center justify-center gap-2 rounded-full bg-success/10 text-[14px] font-medium text-success"><WhatsappLogo className="h-5 w-5" weight="fill" />WhatsApp</a>
                ) : <span />}
                <Link to={task.href} onClick={onClose} className={cn('press flex h-12 items-center justify-center gap-1.5 rounded-full bg-muted text-[14px] font-medium text-foreground', !message && 'col-span-2')}>Open details<ArrowUpRight className="h-4 w-4" weight="bold" /></Link>
              </div>
            </div>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  );
}
