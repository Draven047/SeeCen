// One cached read of everything the workspace needs to decide "what needs me
// now". The Hub, the alert bar, the bell and the sidebar share this query, so
// they render from the same data and never re-fetch on navigation.

import { useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/StoreContext';
import { buildWorkQueue, summariseQueue, type WorkspaceSnapshot, type WorkTask } from '@/lib/workQueue';
import { can } from '@/config/navigation';

export interface WorkspaceData extends WorkspaceSnapshot {
  storeId: string;
  settlements: { id: string; net_amount: number; settlement_date: string; channel: string; status: string }[];
  products: Record<string, { name: string; image: string | null }>;
  fetchedAt: number;
}

const ORDER_FIELDS = 'id, order_number, total, status, fulfillment_status, fulfillment_type, payment_type, is_voided, created_at, sla_deadline, shipped_at, delivered_at, channel, customer_id, shipping_address, cod_confirmed_at, customer:customers(name, phone), order_items(product_id, quantity, total_price)';

async function fetchWorkspace(storeId: string, role: string | null): Promise<WorkspaceData> {
  const empty = Promise.resolve({ data: [] as unknown[], error: null });
  const ops = can(role, '/demo/ndr');
  const stockAccess = can(role, '/demo/inventory');
  const money = can(role, '/demo/finance');
  const [orders, stock, ndr, returns, cod, disputes, settlements, products] = await Promise.all([
    supabase.from('orders').select(ORDER_FIELDS).eq('store_id', storeId).order('created_at', { ascending: false }),
    stockAccess ? supabase.from('store_inventory').select('id, product_id, quantity, min_stock_level, product:products(name, image_urls)').eq('store_id', storeId) : empty,
    ops ? supabase.from('ndr_records').select('id, order_id, reason, attempts, status, created_at').eq('store_id', storeId) : empty,
    can(role, '/demo/returns') ? supabase.from('return_requests').select('id, order_id, status, return_type, reason, refund_amount, created_at').eq('store_id', storeId).eq('status', 'pending') : empty,
    money ? supabase.from('cod_reconciliation').select('*').eq('store_id', storeId) : empty,
    money || ops ? supabase.from('courier_disputes').select('*').eq('store_id', storeId) : empty,
    money ? supabase.from('settlements').select('id, net_amount, settlement_date, channel, status').eq('store_id', storeId) : empty,
    supabase.from('products').select('id, name, image_urls'),
  ]);
  if (orders.error) throw orders.error;
  const rows = <T,>(result: { data: unknown; error: unknown }) => (result.error || !Array.isArray(result.data) ? [] : result.data) as T[];
  return {
    storeId,
    orders: rows(orders),
    stock: rows(stock),
    ndr: rows(ndr),
    returns: rows(returns),
    cod: rows(cod),
    disputes: rows(disputes),
    settlements: rows(settlements),
    products: Object.fromEntries(rows<{ id: string; name: string; image_urls: string[] | null }>(products).map(product => [product.id, { name: product.name, image: product.image_urls?.[0] || null }])),
    fetchedAt: Date.now(),
  };
}

export const workspaceKey = (storeId: string | undefined, role: string | null) => ['workspace', storeId || 'none', role || 'none'] as const;

export function useWorkspace() {
  const { role } = useAuth();
  const { currentStore, loading: storesLoading } = useStore();
  const storeId = currentStore?.id;
  const query = useQuery({
    queryKey: workspaceKey(storeId, role),
    queryFn: () => fetchWorkspace(storeId!, role),
    enabled: !!storeId,
    staleTime: 20_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
  });
  const tasks = useMemo<WorkTask[]>(() => (query.data ? buildWorkQueue(query.data, new Date(query.data.fetchedAt)) : []), [query.data]);
  const summary = useMemo(() => summariseQueue(tasks), [tasks]);
  return {
    data: query.data,
    tasks,
    summary,
    storeId,
    /** True only on a cold first load, never on a cached revisit. */
    loading: storesLoading || (!!storeId && query.isPending),
    noStore: !storesLoading && !storeId,
    error: query.isError,
    refreshing: query.isFetching,
    refetch: query.refetch,
  };
}

/** Call after any write so every surface reading the workspace updates together. */
export function useWorkspaceRefresh() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: ['workspace'] });
}
