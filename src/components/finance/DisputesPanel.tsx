import { useCallback, useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/config/brand';
import { useWorkspaceRefresh } from '@/hooks/useWorkspace';
import { cn } from '@/lib/utils';

interface CourierDispute {
  id: string;
  order_number: string | null;
  courier: string | null;
  type: string;
  status: string;
  claimed_amount: number | null;
  notes: string | null;
  opened_at: string | null;
  created_at?: string | null;
}

const TYPE_LABELS: Record<string, string> = {
  weight_dispute: 'Billed for more weight than shipped',
  damaged: 'Damaged in transit',
  lost: 'Lost shipment',
};

const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  open: { label: 'Open', className: 'text-warning' },
  won: { label: 'Won', className: 'text-success' },
  lost: { label: 'Lost', className: 'text-muted-foreground' },
};

const DAY = 86_400_000;

function daysOpen(dispute: CourierDispute) {
  const opened = new Date(dispute.opened_at || dispute.created_at || '').getTime();
  return Number.isFinite(opened) ? Math.max(0, Math.floor((Date.now() - opened) / DAY)) : null;
}

/** Claims raised with couriers: overbilled weight, damage and lost parcels. */
export function DisputesPanel({ storeId }: { storeId: string }) {
  const refreshWorkspace = useWorkspaceRefresh();
  const [disputes, setDisputes] = useState<CourierDispute[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('courier_disputes').select('*').eq('store_id', storeId).order('opened_at', { ascending: false });
    setFailed(!!error);
    setDisputes((data || []) as CourierDispute[]);
    setLoading(false);
  }, [storeId]);

  useEffect(() => { setLoading(true); void load(); }, [load]);

  const resolve = async (dispute: CourierDispute, outcome: 'won' | 'lost') => {
    setBusy(dispute.id);
    const { error } = await supabase.from('courier_disputes').update({ status: outcome }).eq('id', dispute.id);
    setBusy(null);
    if (error) { toast.error('That did not save. Please try again.'); return; }
    toast.success(outcome === 'won' ? `Claim won — ${formatCurrency(Number(dispute.claimed_amount || 0))} recovered` : 'Claim marked lost');
    await load();
    void refreshWorkspace();
  };

  // Open claims first, oldest at the top: those are the ones to chase.
  const sorted = useMemo(() => [...disputes].sort((a, b) => {
    if ((a.status === 'open') !== (b.status === 'open')) return a.status === 'open' ? -1 : 1;
    return (daysOpen(b) ?? 0) - (daysOpen(a) ?? 0);
  }), [disputes]);
  const open = disputes.filter(dispute => dispute.status === 'open');
  const claimed = open.reduce((sum, dispute) => sum + Number(dispute.claimed_amount || 0), 0);

  return (
    <section aria-labelledby="courier-disputes" className="overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2 border-b border-border px-4 py-4 sm:px-5">
        <div>
          <h3 id="courier-disputes" className="text-[15px] font-semibold text-foreground">Courier disputes</h3>
          <p className="mt-0.5 text-[13px] text-muted-foreground">Claims you have raised with couriers. Follow up until each one is credited.</p>
        </div>
        {!loading && !failed && (
          <p className="num text-[13px] text-muted-foreground"><span className="font-medium text-foreground">{open.length} open</span> · {formatCurrency(claimed)} claimed</p>
        )}
      </header>

      {loading ? (
        <div className="page-skeleton space-y-3 px-5 py-4" role="status" aria-label="Loading disputes">
          {[0, 1].map(key => <div key={key} className="flex items-center gap-4"><div className="min-w-0 flex-1 space-y-2"><div className="sk h-3.5 w-2/5" /><div className="sk h-3 w-3/5" /></div><div className="sk h-3.5 w-14" /></div>)}
        </div>
      ) : failed ? (
        <p role="alert" className="px-5 py-8 text-center text-[13px] text-muted-foreground">Disputes could not be loaded. <button type="button" onClick={() => void load()} className="font-medium text-foreground underline-offset-4 hover:underline">Try again</button></p>
      ) : sorted.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-[15px] font-medium text-foreground">No disputes with couriers</p>
          <p className="mx-auto mt-1 max-w-xs text-[13px] text-muted-foreground">Weight, damage and lost-parcel claims you raise will be tracked here until they are settled.</p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {sorted.map(dispute => {
            const status = STATUS_LABELS[dispute.status] || { label: dispute.status, className: 'text-muted-foreground' };
            const age = daysOpen(dispute);
            return (
              <li key={dispute.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:px-5">
                <div className="min-w-0">
                  <p className="flex min-w-0 items-baseline gap-2">
                    <span className="shrink-0 font-mono text-[12.5px] text-muted-foreground">{dispute.order_number || '—'}</span>
                    <span className="truncate text-[14px] font-medium text-foreground">{TYPE_LABELS[dispute.type] || dispute.type.replace(/_/g, ' ')}</span>
                  </p>
                  <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                    {dispute.courier || 'Courier'}
                    <span aria-hidden="true" className="mx-1.5 text-border-strong">·</span>
                    <span className={cn('font-medium', status.className)}>{status.label}</span>
                    {dispute.status === 'open' && age !== null && <span className="num"> for {age} day{age === 1 ? '' : 's'}</span>}
                    {dispute.notes && <><span aria-hidden="true" className="mx-1.5 text-border-strong">·</span>{dispute.notes}</>}
                  </p>
                </div>
                <p className="num self-start pt-0.5 text-right text-[14px] font-medium text-foreground sm:self-center sm:pt-0">{formatCurrency(Number(dispute.claimed_amount || 0))}</p>
                {dispute.status === 'open' && (
                  <div className="col-span-2 flex items-center gap-1.5 sm:col-span-1 sm:justify-end">
                    <Button variant="outline" size="sm" disabled={busy === dispute.id} onClick={() => void resolve(dispute, 'won')} className="h-8 min-w-[64px] px-3 text-[13px] shadow-none">
                      {busy === dispute.id ? <Loader2 className="animate-spin" aria-label="Saving" /> : 'Won'}
                    </Button>
                    <Button variant="ghost" size="sm" disabled={busy === dispute.id} onClick={() => void resolve(dispute, 'lost')} className="h-8 px-3 text-[13px] text-muted-foreground hover:bg-muted hover:text-foreground">Lost</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
