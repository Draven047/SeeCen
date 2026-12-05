import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useStore } from '@/contexts/StoreContext';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspace } from '@/hooks/useWorkspace';
import { can } from '@/config/navigation';

const DISMISS_KEY = 'seecen-alert-dismissed';

function readDismissed(): string {
  try { return sessionStorage.getItem(DISMISS_KEY) || ''; } catch { return ''; }
}

/**
 * One quiet line under the header when something urgent is waiting and the
 * seller is on a page that does not already show it. It reads the shared work
 * queue, so it never disagrees with the Hub, and a dismissal lasts until the
 * situation changes.
 */
export function WarningBannerSystem() {
  const { currentStore } = useStore();
  const { role } = useAuth();
  const { pathname } = useLocation();
  const { tasks, summary } = useWorkspace();
  const [dismissed, setDismissed] = useState(readDismissed);

  const { data: syncFailed = false } = useQuery({
    queryKey: ['channel-sync-failed', currentStore?.id],
    enabled: !!currentStore && can(role, '/demo/channels'),
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.from('channel_sync_logs').select('id').eq('status', 'failed')
        .gte('started_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()).limit(1);
      return !!data && data.length > 0;
    },
  });

  const alert = useMemo(() => {
    const critical = tasks.filter(task => task.severity === 'critical');
    if (syncFailed) return { id: 'sync', text: 'A channel sync failed in the last 24 hours.', cta: 'View channels', to: '/demo/channels' };
    if (critical.length === 0) return null;
    const bits: string[] = [];
    if (summary.overdueDispatch) bits.push(`${summary.overdueDispatch} order${summary.overdueDispatch === 1 ? '' : 's'} past dispatch time`);
    const ndr = critical.filter(task => task.kind === 'ndr').length;
    if (ndr) bits.push(`${ndr} failed deliver${ndr === 1 ? 'y' : 'ies'} about to expire`);
    const confirm = critical.filter(task => task.kind === 'cod_confirm').length;
    if (confirm) bits.push(`${confirm} risky COD order${confirm === 1 ? '' : 's'} to confirm`);
    const cash = critical.filter(task => task.kind === 'cod_late').length;
    if (cash) bits.push('COD overdue from a courier');
    const stock = critical.filter(task => task.kind === 'stock').length;
    if (stock) bits.push(`${stock} product${stock === 1 ? '' : 's'} out of stock`);
    if (bits.length === 0) return null;
    return { id: critical.map(task => task.id).sort().join('|'), text: `${bits.slice(0, 2).join(' and ')}${bits.length > 2 ? `, and ${bits.length - 2} more` : ''}.`, cta: 'Open the Hub', to: '/demo/dashboard' };
  }, [tasks, summary, syncFailed]);

  // The Hub already leads with this; the order screens need the space.
  const path = pathname.replace(/\/$/, '');
  if (!alert || alert.id === dismissed || path === '/demo/dashboard' || path === '/demo/orders/new') return null;

  const dismiss = () => {
    setDismissed(alert.id);
    try { sessionStorage.setItem(DISMISS_KEY, alert.id); } catch { /* storage unavailable */ }
  };

  return (
    <div role="status" className="flex min-h-10 items-center gap-3 border-b border-border bg-muted/60 px-4 text-[13px] md:px-8 xl:px-10">
      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" />
      <p className="min-w-0 flex-1 truncate text-foreground"><span className="first-letter:uppercase">{alert.text}</span></p>
      <Link to={alert.to} className="inline-flex shrink-0 items-center gap-1 font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {alert.cta}<ArrowRight className="h-3.5 w-3.5" strokeWidth={1.8} />
      </Link>
      <button type="button" onClick={dismiss} aria-label="Dismiss alert" className="-mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
