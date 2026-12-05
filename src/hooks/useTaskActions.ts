// What the action button on a queue row does. Kept beside the queue so the
// Hub and the command bar perform the same writes.

import { useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { orderMessage, waLink } from '@/lib/whatsapp';
import { formatCurrency } from '@/config/brand';
import { useStore } from '@/contexts/StoreContext';
import type { WorkTask } from '@/lib/workQueue';
import { useWorkspaceRefresh } from './useWorkspace';

const STATUS_STAMP: Record<string, string> = { accepted: 'accepted_at', packed: 'packed_at', in_transit: 'shipped_at' };
const DONE_COPY: Record<string, string> = { accepted: 'accepted', packed: 'marked packed', in_transit: 'handed to the courier' };

export function useTaskActions() {
  const refresh = useWorkspaceRefresh();
  const { currentStore } = useStore();
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (task: WorkTask): Promise<boolean> => {
    if (task.action.type === 'link') return false;
    setBusy(task.id);
    try {
      if (task.action.type === 'advance_order' && task.orderId && task.action.nextStatus) {
        const next = task.action.nextStatus;
        const stamp = STATUS_STAMP[next];
        const { error } = await supabase.from('orders')
          .update({ fulfillment_status: next, ...(stamp ? { [stamp]: new Date().toISOString() } : {}) })
          .eq('id', task.orderId);
        if (error) throw error;
        toast.success(`${task.ref || 'Order'} ${DONE_COPY[next] || 'updated'}`);
      } else if (task.action.type === 'reattempt' && task.ndrId) {
        const [ndr, order] = await Promise.all([
          supabase.from('ndr_records').update({ status: 'reattempt_scheduled', last_attempt_at: new Date().toISOString() }).eq('id', task.ndrId),
          task.orderId ? supabase.from('orders').update({ fulfillment_status: 'in_transit' }).eq('id', task.orderId) : Promise.resolve({ error: null }),
        ]);
        if (ndr.error || order.error) throw ndr.error || order.error;
        toast.success(`Reattempt requested for ${task.ref || 'the order'}`);
      } else if (task.action.type === 'confirm_cod' && task.orderId) {
        const message = `Hi ${(task.customerName || '').trim().split(' ')[0] || 'there'}! This is ${currentStore?.name || 'the store'} confirming your cash-on-delivery order ${task.ref || ''}${task.amount ? ` for ${formatCurrency(task.amount)}` : ''}. Reply YES and we'll ship it today. You can also pay online now and skip the cash at the door.`;
        const link = waLink(task.phone, message);
        if (link) window.open(link, '_blank', 'noopener,noreferrer');
        const { error } = await supabase.from('orders').update({ cod_confirmed_at: new Date().toISOString() }).eq('id', task.orderId);
        if (error) throw error;
        toast.success(`${task.ref || 'Order'} marked confirmed`, { description: link ? 'WhatsApp opened with the confirmation message.' : 'No phone number on file, so no message was sent.' });
      }
      await refresh();
      return true;
    } catch {
      toast.error('That did not save. Please try again.');
      return false;
    } finally {
      setBusy(null);
    }
  };

  /** A reminder a seller can send from a failed-delivery row. */
  const ndrMessageLink = (task: WorkTask) => waLink(task.phone, orderMessage('ndr', { customerName: task.customerName, orderNumber: task.ref || '', storeName: currentStore?.name }));

  return { run, busy, ndrMessageLink };
}
