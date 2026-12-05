import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { animate, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import {
  ArrowUUpLeft, CaretRight, CheckCircle, CurrencyInr, Package, Scales, ShieldWarning, Stack, WarningDiamond, type Icon,
} from '@phosphor-icons/react';
import { formatCurrency } from '@/config/brand';
import { cn } from '@/lib/utils';
import { EASE_OUT } from '@/components/motion/primitives';
import type { TaskKind, WorkTask } from '@/lib/workQueue';

export const KIND_ICON: Record<TaskKind, Icon> = {
  dispatch: Package, ndr: WarningDiamond, cod_confirm: ShieldWarning, cod_late: CurrencyInr,
  dispute: Scales, stock: Stack, return: ArrowUUpLeft,
};
export const TILE = { critical: 'bg-destructive/10 text-destructive', warning: 'bg-warning/10 text-warning', normal: 'bg-muted text-foreground' };
export const DUE = { critical: 'bg-destructive/10 text-destructive', warning: 'bg-warning/10 text-warning', normal: 'bg-muted text-muted-foreground' };
const THRESHOLD = 96;

/**
 * A task as a card. Swipe it right to do the main action, or tap it to see
 * everything about it. The colour behind the card grows as you pull.
 */
export function SwipeTask({ task, onRun, onOpen }: { task: WorkTask; onRun: (task: WorkTask) => Promise<boolean | void>; onOpen: (task: WorkTask) => void }) {
  const navigate = useNavigate();
  const x = useMotionValue(0);
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const reveal = useTransform(x, [0, THRESHOLD], [0, 1]);
  const iconScale = useTransform(x, [0, THRESHOLD, THRESHOLD + 40], [0.6, 1, 1.15]);
  const Icon = KIND_ICON[task.kind];

  const finish = async () => {
    if (navigator.vibrate) navigator.vibrate(12);
    if (task.action.type === 'link') { navigate(task.href); return; }
    setBusy(true);
    await animate(x, 420, { duration: 0.28, ease: EASE_OUT });
    const ok = await onRun(task);
    if (ok === false) { setBusy(false); animate(x, 0, { type: 'spring', stiffness: 400, damping: 32 }); }
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    setArmed(false);
    if (info.offset.x > THRESHOLD || info.velocity.x > 700) void finish();
    else animate(x, 0, { type: 'spring', stiffness: 520, damping: 34 });
  };

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginTop: 0, transition: { duration: 0.3, ease: EASE_OUT } }}
      transition={{ duration: 0.45, ease: EASE_OUT }}
      className="relative"
    >
      <motion.div
        aria-hidden="true"
        style={{ opacity: reveal }}
        className={cn('absolute inset-0 flex items-center gap-2.5 rounded-[22px] pl-5 text-[14px] font-semibold', armed ? 'bg-success text-success-foreground' : 'bg-primary text-primary-foreground')}
      >
        <motion.span style={{ scale: iconScale }} className="flex"><CheckCircle className="h-6 w-6" weight="fill" /></motion.span>
        {task.action.label}
      </motion.div>
      <motion.div
        drag={busy ? false : 'x'}
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: 0.04, right: 0.9 }}
        style={{ x, touchAction: 'pan-y' }}
        onDrag={(_, info) => setArmed(info.offset.x > THRESHOLD)}
        onDragEnd={onDragEnd}
        whileTap={{ scale: 0.985 }}
        onTap={() => { if (Math.abs(x.get()) < 4) onOpen(task); }}
        role="button"
        tabIndex={0}
        aria-label={`${task.title}${task.ref ? `, ${task.ref}` : ''}. ${task.reason}. ${task.due || ''}. Swipe right to ${task.action.label.toLowerCase()}, or open for details.`}
        onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(task); } }}
        className="relative flex cursor-grab items-center gap-3 rounded-[22px] bg-card p-3.5 shadow-card active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', TILE[task.severity])}>
          <Icon className="h-[22px] w-[22px]" weight="duotone" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[15px] font-semibold tracking-[-0.015em] text-foreground">{task.title}</span>
            {task.amount ? <span className="num shrink-0 text-[15px] font-semibold tracking-[-0.01em] text-foreground">{formatCurrency(task.amount)}</span> : null}
          </span>
          <span className="mt-0.5 block truncate text-[13px] text-muted-foreground">{task.ref ? <span className="font-mono text-[12px] text-subtle">{task.ref} · </span> : null}{task.reason}</span>
          {task.due && <span className={cn('mt-2 inline-flex h-6 items-center rounded-full px-2.5 text-[12px] font-semibold', DUE[task.severity])}>{task.due}</span>}
        </span>
        <CaretRight className="h-4 w-4 shrink-0 text-subtle" weight="bold" aria-hidden="true" />
      </motion.div>
    </motion.li>
  );
}
