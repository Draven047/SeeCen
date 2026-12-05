import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useStore } from '@/contexts/StoreContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import {
  Inbox, Search, Filter, RefreshCw, Upload, Store, Globe, Instagram,
  MessageCircle, ShoppingCart, FileSpreadsheet, Package, AlertTriangle,
  Clock, Plus, X, ArrowUpDown, ExternalLink, Loader2, List, ScanLine,
  CheckCircle2, XCircle, PackageCheck, Truck, Timer, ChevronRight,
  User, MapPin, FileText, Printer
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import {
  type SalesChannel,
  CHANNEL_CONFIG, FULFILLMENT_CONFIG,
  parseCSVOrders, type ChannelOrder, getSlaStatus,
} from '@/lib/channelConnectors';
import { PageLoading } from '@/components/ui/page-loading';
import { Checkbox } from '@/components/ui/checkbox';
import { generatePackSlip } from '@/lib/packSlip';
import { ORDER_MESSAGE_LABELS, orderMessage, waLink, type OrderMessageKind } from '@/lib/whatsapp';
import { buyerHistories, rtoRisk } from '@/lib/rtoRisk';
import { isPastDispatch, needsCodConfirmation } from '@/lib/workQueue';
import { useWorkspaceRefresh } from '@/hooks/useWorkspace';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { NewOrderFAB } from '@/components/layout/NewOrderFAB';
import '@/components/orders/order-queue.css';

const PRE_DISPATCH_STATUSES = ['new', 'unfulfilled', 'accepted', 'picking', 'packed', 'ready'];

interface OrderRow {
  id: string;
  order_number: string;
  invoice_number: string | null;
  status: string;
  channel: SalesChannel;
  fulfillment_status: string;
  external_channel_order_number: string | null;
  is_finalized: boolean;
  is_voided: boolean;
  total: number;
  subtotal: number;
  tax: number;
  items_count: number;
  payment_type: string;
  payment_status: string;
  fulfillment_type: string;
  sla_deadline: string | null;
  created_at: string;
  created_by: string;
  store_id: string | null;
  notes: string | null;
  shipping_address: string | null;
  customer_id: string | null;
  cod_confirmed_at: string | null;
  customers: { name: string; phone?: string } | null;
  store: { name: string } | null;
}

interface OrderItem {
  id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  cigar: { name: string } | null;
  product: { name: string } | null;
}

const CHANNEL_ICONS: Record<string, React.ElementType> = {
  in_store: Store, website: Globe, instagram: Instagram,
  whatsapp: MessageCircle, marketplace: ShoppingCart, csv_import: FileSpreadsheet,
};

// ─── Status Tabs ───
const STATUS_TABS = [
  { key: 'all', label: 'All orders', statuses: [] },
  { key: 'new_orders', label: 'New', statuses: ['new', 'unfulfilled'] },
  { key: 'accepted', label: 'Accepted', statuses: ['accepted'] },
  { key: 'picking', label: 'Picking', statuses: ['picking'] },
  { key: 'packed', label: 'Packed', statuses: ['packed'] },
  { key: 'ready', label: 'Ready', statuses: ['ready'] },
  { key: 'scheduled', label: 'Scheduled', statuses: ['pickup_scheduled', 'handover'] },
  { key: 'in_transit', label: 'In Transit', statuses: ['in_transit'] },
  { key: 'delivered', label: 'Delivered', statuses: ['delivered', 'fulfilled'] },
  { key: 'issues', label: 'Issues', statuses: ['declined', 'cancelled', 'failed_delivery', 'rto', 'returned', 'partial_fulfilled', 'partially_fulfilled'] },
  { key: 'open', label: 'To fulfill', statuses: [...PRE_DISPATCH_STATUSES, 'pickup_scheduled', 'handover'] },
];

const QUEUE_VIEWS = ['all', 'open', 'in_transit', 'delivered', 'issues'];

// Focused views the Hub and the bell link to with ?view=…
const FOCUS_VIEWS: Record<string, { label: string; empty: string }> = {
  late: { label: 'Past dispatch time', empty: 'No orders are past their dispatch time' },
  confirm: { label: 'COD to confirm', empty: 'No cash-on-delivery orders are waiting for confirmation' },
};

const NEXT_STATUS: Record<string, { label: string; status: string; icon: React.ElementType }> = {
  new_orders: { label: 'Accept', status: 'accepted', icon: CheckCircle2 },
  accepted: { label: 'Start Picking', status: 'picking', icon: Package },
  picking: { label: 'Mark Packed', status: 'packed', icon: PackageCheck },
  packed: { label: 'Ready for Pickup', status: 'ready', icon: Truck },
  ready: { label: 'Hand to Courier', status: 'pickup_scheduled', icon: Truck },
  scheduled: { label: 'In Transit', status: 'in_transit', icon: Truck },
  in_transit: { label: 'Mark Delivered', status: 'delivered', icon: CheckCircle2 },
};

type SortMode = 'urgency' | 'newest' | 'oldest' | 'highest';

function getNextAction(order: OrderRow) {
  if (order.is_voided) return undefined;
  const stage = STATUS_TABS.find(tab => tab.statuses.includes(order.fulfillment_status));
  return stage ? NEXT_STATUS[stage.key] : undefined;
}

function getUrgencyScore(order: OrderRow): number {
  if (!getNextAction(order)) return 3;
  if (!order.sla_deadline) return 3;
  const diff = new Date(order.sla_deadline).getTime() - Date.now();
  if (diff < 0) return 0; // breached
  if (diff < 30 * 60 * 1000) return 1; // <30min
  if (diff < 2 * 60 * 60 * 1000) return 2; // <2h
  return 3;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

// ─── Timeline Steps ───
const TIMELINE_STEPS = [
  { key: 'new', label: 'Created' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'picking', label: 'Picking' },
  { key: 'packed', label: 'Packed' },
  { key: 'ready', label: 'Ready' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'delivered', label: 'Delivered' },
];

function getTimelineIndex(status: string): number {
  const map: Record<string, number> = {
    new: 0, unfulfilled: 0, accepted: 1, picking: 2, packed: 3,
    ready: 4, pickup_scheduled: 4, handover: 4, in_transit: 5,
    delivered: 6, fulfilled: 6,
  };
  return map[status] ?? -1;
}

export default function Orders() {
  const { t } = useTranslation();
  const { user, role } = useAuth();
  const { currentStore } = useStore();
  const navigate = useNavigate();
  const useDetailSheet = useIsMobile(1180);
  const canCreateOrder = role === 'admin' || role === 'manager' || role === 'sales';

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const updatingRef = useRef(false);
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [fulfillmentTypeFilter, setFulfillmentTypeFilter] = useState<string>('all');

  const [activeTab, setActiveTab] = useState('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bulkIds, setBulkIds] = useState<Set<string>>(new Set());
  const [sortMode, setSortMode] = useState<SortMode>('urgency');
  const [posMode, setPosMode] = useState(false);

  // Detail panel
  const [detailItems, setDetailItems] = useState<OrderItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [itemsError, setItemsError] = useState(false);
  const detailPanelRef = useRef<HTMLElement>(null);

  // Action dialogs
  const [declineDialogOpen, setDeclineDialogOpen] = useState(false);
  const [declineReason, setDeclineReason] = useState('');

  // CSV import
  const [showCSVDialog, setShowCSVDialog] = useState(false);
  const [csvPreview, setCSVPreview] = useState<ChannelOrder[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const storeId = currentStore?.id;
  const fetchSequence = useRef(0);
  const fetchOrders = useCallback(async () => {
    const sequence = ++fetchSequence.current;
    setLoading(true);
    setLoadError(null);
    try {
      let query = supabase
        .from('orders')
        .select('id, order_number, invoice_number, status, channel, fulfillment_status, external_channel_order_number, is_finalized, is_voided, total, subtotal, tax, items_count, payment_type, payment_status, fulfillment_type, sla_deadline, created_at, created_by, store_id, notes, shipping_address, customer_id, cod_confirmed_at, customers(name, phone), store:stores(name)')
        .order('created_at', { ascending: false })
        .limit(500);
      if (storeId) query = query.eq('store_id', storeId);
      const { data, error } = await query;
      if (error) throw error;
      if (sequence === fetchSequence.current) {
        // Older demo rows use aliases that are not present in the channel/status filters.
        setOrders(((data as unknown as OrderRow[]) || []).map(order => ({
          ...order,
          channel: (order.channel as string) === 'walk_in' ? 'in_store' : order.channel,
          fulfillment_status: order.fulfillment_status === 'pending' ? 'new' : order.fulfillment_status,
        })));
      }
    } catch {
      if (sequence === fetchSequence.current) setLoadError('Orders could not be loaded. Please try again.');
    } finally {
      if (sequence === fetchSequence.current) setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    setOrders([]);
    setSelectedId(null);
    void fetchOrders();
    return () => { fetchSequence.current += 1; };
  }, [fetchOrders]);

  // Fetch items when selection changes
  useEffect(() => {
    let cancelled = false;
    setDetailItems([]);
    setItemsError(false);
    if (!selectedId) return;
    (async () => {
      setLoadingItems(true);
      try {
        const { data, error } = await supabase
          .from('order_items')
          .select('id, quantity, unit_price, total_price, cigar:cigars(name), product:products(name)')
          .eq('order_id', selectedId);
        if (error) throw error;
        if (!cancelled) setDetailItems((data as unknown as OrderItem[]) || []);
      } catch {
        if (!cancelled) setItemsError(true);
      } finally {
        if (!cancelled) setLoadingItems(false);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedId]);

  // Keeps the Hub, the bell and the sidebar counts in step with changes made here.
  const refreshWorkspace = useWorkspaceRefresh();

  // ─── Focused view from the URL (?view=late | ?view=confirm) ───
  const [searchParams, setSearchParams] = useSearchParams();
  const viewParam = searchParams.get('view') || '';
  const focusView = FOCUS_VIEWS[viewParam] ? viewParam : null;
  const clearFocusView = useCallback(() => {
    setSearchParams(prev => { const next = new URLSearchParams(prev); next.delete('view'); return next; }, { replace: true });
  }, [setSearchParams]);
  // Earlier outcomes for each buyer feed the return-risk score, exactly as the Hub does.
  const historyOf = useMemo(() => buyerHistories(orders), [orders]);
  // Arriving on a focused view starts from the whole queue so no matching order is hidden.
  useEffect(() => { if (focusView) { setActiveTab('all'); setSelectedId(null); } }, [focusView]);

  // ─── Filtering ───
  const filtered = useMemo(() => {
    const now = new Date();
    return orders.filter(o => {
      if (focusView === 'late' && !isPastDispatch(o, now, historyOf(o))) return false;
      if (focusView === 'confirm' && !needsCodConfirmation(o, historyOf(o))) return false;
      const term = search.trim().toLowerCase();
      const matchSearch = !term ||
        o.order_number.toLowerCase().includes(term) ||
        o.customers?.name?.toLowerCase().includes(term) ||
        o.external_channel_order_number?.toLowerCase().includes(term);
      const matchChannel = channelFilter === 'all' || o.channel === channelFilter;
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      const matchPayment = paymentFilter === 'all' || o.payment_type === paymentFilter;
      const matchFType = fulfillmentTypeFilter === 'all' || o.fulfillment_type === fulfillmentTypeFilter;
      return matchSearch && matchChannel && matchStatus && matchPayment && matchFType;
    });
  }, [orders, search, channelFilter, statusFilter, paymentFilter, fulfillmentTypeFilter, focusView, historyOf]);

  // Count per tab
  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    STATUS_TABS.forEach(tab => {
      counts[tab.key] = tab.key === 'all' ? filtered.length : filtered.filter(o => tab.statuses.includes(o.fulfillment_status)).length;
    });
    return counts;
  }, [filtered]);

  // Queue for active tab
  const queue = useMemo(() => {
    const tab = STATUS_TABS.find(t => t.key === activeTab);
    if (!tab) return [];
    const items = filtered.filter(o => tab.key === 'all' || tab.statuses.includes(o.fulfillment_status));

    // Sort
    if (sortMode === 'urgency') {
      items.sort((a, b) => {
        const ua = getUrgencyScore(a), ub = getUrgencyScore(b);
        if (ua !== ub) return ua - ub;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
    } else if (sortMode === 'newest') {
      items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } else if (sortMode === 'oldest') {
      items.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    } else if (sortMode === 'highest') {
      items.sort((a, b) => Number(b.total) - Number(a.total));
    }
    return items;
  }, [filtered, activeTab, sortMode]);

  const selectedOrder = selectedId ? orders.find(o => o.id === selectedId) : null;
  const bulkAction = NEXT_STATUS[activeTab];
  const bulkEligible = queue.filter(order => bulkAction && getNextAction(order)?.status === bulkAction.status);
  const selectedBulkOrders = bulkEligible.filter(order => bulkIds.has(order.id));

  useEffect(() => {
    const panel = detailPanelRef.current;
    if (!panel || useDetailSheet) return;
    // The sticky panel starts below the toolbar. Keep its actions in the viewport
    // both before and after the page scrolls past that toolbar.
    const fitPanel = () => {
      const top = Math.max(80, panel.getBoundingClientRect().top);
      panel.style.setProperty('--detail-height', `${Math.max(240, window.innerHeight - top - 16)}px`);
    };
    fitPanel();
    const observer = new ResizeObserver(fitPanel);
    if (panel.parentElement) observer.observe(panel.parentElement);
    window.addEventListener('resize', fitPanel);
    window.addEventListener('scroll', fitPanel, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fitPanel);
      window.removeEventListener('scroll', fitPanel);
    };
  }, [selectedId, useDetailSheet]);

  useEffect(() => { setBulkIds(new Set()); }, [activeTab, search, channelFilter, statusFilter, paymentFilter, fulfillmentTypeFilter, storeId, focusView]);

  const activeFilterCount = [channelFilter, statusFilter, paymentFilter, fulfillmentTypeFilter]
    .filter(f => f !== 'all').length;
  const hasSearchOrFilters = activeFilterCount > 0 || search.trim().length > 0;

  const clearAllFilters = () => {
    setSearch(''); setChannelFilter('all'); setStatusFilter('all');
    setPaymentFilter('all'); setFulfillmentTypeFilter('all');
  };

  const formatCurrency = (v: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

  // ─── Bulk selection ───
  const toggleBulk = (orderId: string) => {
    setBulkIds(prev => {
      const next = new Set(prev);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  };

  const bulkAdvance = async () => {
    if (!bulkAction || selectedBulkOrders.length === 0 || updatingRef.current) return;
    const ids = selectedBulkOrders.map(order => order.id);
    const sequence = fetchSequence.current;
    updatingRef.current = true;
    setUpdatingId('bulk');
    try {
      const { error } = await supabase.from('orders')
        .update({ fulfillment_status: bulkAction.status })
        .in('id', ids)
        .in('fulfillment_status', STATUS_TABS.find(tab => tab.key === activeTab)!.statuses);
      if (error) throw error;
      toast.success(`${ids.length} ${t('orders')} ${t('moved to')} ${t(bulkAction.status.replace(/_/g, ' '))}`);
      setBulkIds(new Set());
      void refreshWorkspace();
      if (sequence === fetchSequence.current) await fetchOrders();
    } catch {
      toast.error('Failed to update selected orders');
    } finally {
      updatingRef.current = false;
      setUpdatingId(null);
    }
  };

  // ─── Actions ───
  const updateStatus = async (orderId: string, newStatus: string, declinedReason?: string) => {
    if (updatingRef.current) return false;
    updatingRef.current = true;
    setUpdatingId(orderId);
    try {
      const { error } = await supabase.from('orders').update({ fulfillment_status: newStatus, ...(declinedReason !== undefined ? { declined_reason: declinedReason } : {}) }).eq('id', orderId);
      if (error) throw error;
      setOrders(current => current.map(order => order.id === orderId ? { ...order, fulfillment_status: newStatus } : order));
      void refreshWorkspace();
      toast.success(`Order moved to ${newStatus.replace(/_/g, ' ')}`);
      return true;
    } catch {
      toast.error('Failed to update order status');
      return false;
    } finally {
      updatingRef.current = false;
      setUpdatingId(null);
    }
  };

  const handleDecline = async () => {
    if (!selectedId) return;
    if (await updateStatus(selectedId, 'declined', declineReason)) {
      setDeclineDialogOpen(false);
      setDeclineReason('');
    }
  };

  const selectOrder = (id: string) => {
    setSelectedId(id);
  };

  // CSV Import
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = parseCSVOrders(ev.target?.result as string);
      setCSVPreview(result.orders); setCsvErrors(result.errors); setShowCSVDialog(true);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleImportCSV = async () => {
    if (csvPreview.length === 0) return;
    setImporting(true);
    try {
      const storeId = currentStore?.id || null;
      for (const order of csvPreview) {
        let customerId: string | null = null;
        if (order.customer_phone) {
          const { data: existing } = await supabase.from('customers').select('id').eq('phone', order.customer_phone).maybeSingle();
          if (existing) customerId = existing.id;
          else {
            const { data: newCust } = await supabase.from('customers').insert({ name: order.customer_name, phone: order.customer_phone, email: order.customer_email || null, created_by: user!.id }).select('id').single();
            customerId = newCust?.id || null;
          }
        }
        await supabase.from('orders').insert({
          created_by: user!.id, customer_id: customerId, store_id: storeId,
          subtotal: order.subtotal, total: order.total, tax: 0,
          status: 'created' as const, channel: 'csv_import',
          fulfillment_status: 'new', external_order_id: order.external_order_id,
          external_channel_order_number: order.external_channel_order_number,
          notes: order.notes || null, shipping_address: order.shipping_address || null,
          order_number: 'PENDING', items_count: order.items.reduce((s, i) => s + i.quantity, 0),
        });
      }
      toast.success(`Imported ${csvPreview.length} orders`);
      setShowCSVDialog(false); setCSVPreview([]); setCsvErrors([]);
      fetchOrders();
    } catch (err: unknown) {
      toast.error('Import failed: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally { setImporting(false); }
  };

  // ─── Detail Panel Content (shared desktop/mobile) ───
  const renderDetailPanel = () => {
    if (!selectedOrder) {
      return (
        <div className="flex flex-col items-center justify-center h-full py-20 text-center">
          <Package className="w-10 h-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">{t('Select an order to view details')}</p>
          <p className="text-xs text-muted-foreground/60 mt-1">{t('Click any order from the queue')}</p>
        </div>
      );
    }

    const chCfg = CHANNEL_CONFIG[selectedOrder.channel] || CHANNEL_CONFIG.in_store;
    const ffCfg = FULFILLMENT_CONFIG[selectedOrder.fulfillment_status] || FULFILLMENT_CONFIG.new;
    const ChIcon = CHANNEL_ICONS[selectedOrder.channel] || Package;
    const sla = getSlaStatus(getNextAction(selectedOrder) ? selectedOrder.sla_deadline : null);
    const timelineIdx = getTimelineIndex(selectedOrder.fulfillment_status);
    const nextAction = getNextAction(selectedOrder);

    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="p-4 space-y-4">
            {/* Header */}
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <h3 className="min-w-0 break-words font-bold text-base">
                  {selectedOrder.external_channel_order_number || selectedOrder.order_number}
                </h3>
                <span className={cn('inline-flex shrink-0 items-center px-2 py-0.5 rounded-full text-xs font-medium', ffCfg.color)}>
                  {ffCfg.label}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className={cn('inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-medium', chCfg.color)}>
                  <ChIcon className="w-2.5 h-2.5" /> {chCfg.label}
                </span>
                <Badge variant={selectedOrder.payment_type === 'cod' ? 'outline' : 'secondary'} className="text-[10px] px-1.5">
                  {selectedOrder.payment_type === 'cod' ? 'COD' : 'Prepaid'}
                </Badge>
                {getNextAction(selectedOrder) && selectedOrder.sla_deadline && (
                  <span className={cn('text-[10px] font-medium flex items-center gap-0.5', sla.color)}>
                    {sla.urgent && <AlertTriangle className="w-2.5 h-2.5" />}
                    {sla.label}
                  </span>
                )}
                <span className="text-[10px] text-muted-foreground ml-auto">{timeAgo(selectedOrder.created_at)}</span>
              </div>
            </div>

            {/* RTO risk assessment for undispatched orders */}
            {!selectedOrder.is_voided && PRE_DISPATCH_STATUSES.includes(selectedOrder.fulfillment_status) && (() => {
              const risk = rtoRisk(selectedOrder, historyOf(selectedOrder));
              if (risk.level === 'low') return null;
              return (
                <div className={cn(
                  'rounded-xl border px-3 py-2.5',
                  risk.level === 'high' ? 'border-destructive/30 bg-destructive/5' : 'border-warning/30 bg-warning/5',
                )}>
                  <p className={cn('text-xs font-bold', risk.level === 'high' ? 'text-destructive' : 'text-warning')}>
                    {risk.level === 'high' ? 'High' : 'Medium'} RTO risk · {risk.score}/100
                  </p>
                  <ul className="mt-1 space-y-0.5">
                    {risk.reasons.map(reason => (
                      <li key={reason} className="text-[11px] text-muted-foreground">• {reason}</li>
                    ))}
                  </ul>
                  {selectedOrder.payment_type === 'cod' && selectedOrder.customers?.phone && (
                    <p className="mt-1.5 text-[11px] font-medium text-foreground">
                      Tip: confirm on WhatsApp before dispatch to avoid a bounced COD parcel.
                    </p>
                  )}
                </div>
              );
            })()}

            <Separator />

            {/* Customer */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <User className="w-3 h-3" /> {t('Customer')}
              </h4>
              <p className="text-sm font-medium">{selectedOrder.customers?.name || 'Walk-in'}</p>
              {selectedOrder.customers?.phone && (
                <p className="text-xs text-muted-foreground">{selectedOrder.customers.phone}</p>
              )}
              {selectedOrder.shipping_address && (
                <p className="text-xs text-muted-foreground flex items-start gap-1">
                  <MapPin className="w-3 h-3 mt-0.5 shrink-0" />
                  {selectedOrder.shipping_address}
                </p>
              )}
            </div>

            <Separator />

            {/* Items */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Package className="w-3 h-3" /> Items ({selectedOrder.items_count})
              </h4>
              {loadingItems ? (
                <div role="status" aria-label="Loading order items" className="h-16 rounded-lg animate-shimmer" />
              ) : itemsError ? (
                <p role="alert" className="text-sm text-destructive">Items could not be loaded. Reopen this order to retry.</p>
              ) : detailItems.length > 0 ? (
                <div className="space-y-1.5">
                  {detailItems.map(item => (
                    <div key={item.id} className="flex items-center justify-between text-sm py-1">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm break-words">{item.product?.name || item.cigar?.name || 'Unknown'}</p>
                        <p className="text-[11px] text-muted-foreground">Qty: {item.quantity} × {formatCurrency(item.unit_price)}</p>
                      </div>
                      <span className="font-medium text-sm shrink-0 ml-2">{formatCurrency(item.total_price)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">No items loaded</p>
              )}
            </div>

            <Separator />

            {/* Summary */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Subtotal</span>
                <span>{formatCurrency(Number(selectedOrder.subtotal || 0))}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Tax</span>
                <span>{formatCurrency(Number(selectedOrder.tax || 0))}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1 border-t border-border">
                <span>Total</span>
                <span>{formatCurrency(Number(selectedOrder.total))}</span>
              </div>
            </div>

            <Separator />

            {/* Timeline */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                <Timer className="w-3 h-3" /> Progress
              </h4>
              <ol aria-label="Fulfillment progress" className="grid grid-cols-4 gap-x-2 gap-y-3">
                {TIMELINE_STEPS.map((step, i) => {
                  const done = i <= timelineIdx;
                  const active = i === timelineIdx;
                  return (
                    <li key={step.key} aria-current={active ? 'step' : undefined} className="min-w-0 space-y-2">
                      <div className={cn(
                        'w-2 h-2 rounded-full shrink-0 transition-colors',
                        done ? 'bg-primary' : 'bg-muted-foreground/20',
                        active && 'ring-2 ring-primary/30'
                      )} />
                      <span className={cn('block text-xs', done ? 'font-medium text-primary' : 'text-muted-foreground')}>{step.label}</span>
                    </li>
                  );
                })}
              </ol>
            </div>

            {selectedOrder.notes && (
              <>
                <Separator />
                <div className="space-y-1">
                  <h4 className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
                    <FileText className="w-3 h-3" /> {t('Notes')}
                  </h4>
                  <p className="text-xs text-muted-foreground">{selectedOrder.notes}</p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Actions Footer */}
        <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-border bg-background p-3">
          {/* Primary action */}
          {nextAction && (
            <Button
              className="col-span-2 min-h-11 w-full gap-2"
              size="sm"
              disabled={updatingId !== null}
              onClick={() => updateStatus(selectedOrder.id, nextAction.status)}
            >
              {updatingId === selectedOrder.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <nextAction.icon className="w-4 h-4" />}
              {updatingId === selectedOrder.id ? t('Updating...') : t(nextAction.label)}
            </Button>
          )}

          {/* Decline for new orders */}
          {nextAction?.status === 'accepted' && (
            <Button
              variant="outline"
              className="min-h-11 w-full gap-2 text-destructive hover:text-destructive"
              size="sm"
              disabled={updatingId !== null}
              onClick={() => setDeclineDialogOpen(true)}
            >
              <XCircle className="w-4 h-4" />
              {t('Decline')}
            </Button>
          )}

          {/* WhatsApp status update */}
          {selectedOrder.customers?.phone && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="min-h-11 w-full gap-2 text-[#187c40] hover:text-[#126b35]" size="sm">
                  <MessageCircle className="w-4 h-4" />
                  {t('WhatsApp')}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="center" className="w-64 p-1.5">
                {(Object.keys(ORDER_MESSAGE_LABELS) as OrderMessageKind[]).map(kind => (
                  <button
                    key={kind}
                    type="button"
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    onClick={() => {
                      const link = waLink(
                        selectedOrder.customers?.phone,
                        orderMessage(kind, {
                          customerName: selectedOrder.customers?.name,
                          orderNumber: selectedOrder.order_number,
                          total: Number(selectedOrder.total),
                          storeName: selectedOrder.store?.name,
                        })
                      );
                      if (link) window.open(link, '_blank', 'noopener');
                    }}
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
                    {ORDER_MESSAGE_LABELS[kind]}
                  </button>
                ))}
              </PopoverContent>
            </Popover>
          )}

          {/* Pack slip */}
          <Button
            variant="outline"
            className="min-h-11 w-full gap-2"
            size="sm"
            disabled={loadingItems || itemsError}
            onClick={() =>
              generatePackSlip(
                {
                  orderNumber: selectedOrder.order_number,
                  createdAt: selectedOrder.created_at,
                  customerName: selectedOrder.customers?.name || 'Walk-in',
                  phone: selectedOrder.customers?.phone,
                  shippingAddress: selectedOrder.shipping_address,
                  storeName: selectedOrder.store?.name,
                  channel: selectedOrder.channel,
                  paymentType: selectedOrder.payment_type,
                  total: Number(selectedOrder.total),
                  notes: selectedOrder.notes,
                },
                detailItems.map(item => ({
                  name: item.cigar?.name || item.product?.name || 'Item',
                  quantity: item.quantity,
                }))
              )
            }
          >
            <Printer className="w-4 h-4" />
            {t('Pack slip')}
          </Button>

          {/* Full details link */}
          <Button
            variant="ghost"
            className="col-span-2 min-h-11 w-full gap-2 text-sm"
            size="sm"
            onClick={() => navigate(`/demo/orders/${selectedOrder.id}`)}
          >
            {t('Open Full Details')} <ExternalLink className="w-3 h-3" />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <DashboardLayout>
      <div className="orders-workspace flex min-w-0 flex-col pb-20 md:pb-0">
        {/* ─── Header ─── */}
        <div className="mb-5 shrink-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold">{t('Orders')}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{currentStore?.name || 'All stores'}</p>
            </div>
            {canCreateOrder && <Button className="min-h-11 shrink-0 gap-1.5" onClick={() => navigate('/demo/orders/new')}>
              <Plus className="h-4 w-4" /> {t('New order')}
            </Button>}
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-[1_1_0%]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search orders"
                placeholder={t('Search order or customer')}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="h-11 rounded-md bg-card pl-9 pr-11 text-base md:text-sm"
              />
              {search && <button type="button" aria-label="Clear search" className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-primary" onClick={() => setSearch('')}><X className="h-4 w-4" /></button>}
            </div>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="icon" title="Filter orders" className="relative h-11 w-11 shrink-0" aria-label={`Filters${activeFilterCount ? `, ${activeFilterCount} active` : ''}`}>
                  <Filter className="h-4 w-4" />
                  {activeFilterCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[10px] text-primary-foreground">{activeFilterCount}</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-72 max-w-[calc(100vw-2rem)] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-4" align="end" collisionPadding={12}>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Filters</span>
                    {activeFilterCount > 0 && <Button variant="ghost" className="min-h-11 text-xs" onClick={clearAllFilters}>Clear all</Button>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="order-channel">Channel</Label>
                    <Select value={channelFilter} onValueChange={setChannelFilter}>
                      <SelectTrigger id="order-channel" className="h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All channels</SelectItem>
                        {Object.entries(CHANNEL_CONFIG).map(([channel, config]) => <SelectItem key={channel} value={channel}>{config.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="order-payment">Payment</Label>
                    <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                      <SelectTrigger id="order-payment" className="h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All payments</SelectItem>
                        <SelectItem value="cod">COD</SelectItem>
                        <SelectItem value="prepaid">Prepaid</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="order-fulfillment">Fulfillment type</Label>
                    <Select value={fulfillmentTypeFilter} onValueChange={setFulfillmentTypeFilter}>
                      <SelectTrigger id="order-fulfillment" className="h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All types</SelectItem>
                        <SelectItem value="self_ship">Self Ship</SelectItem>
                        <SelectItem value="marketplace_logistics">Marketplace</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
            <Button variant="outline" size="icon" title="Refresh orders" className="h-11 w-11 shrink-0" onClick={fetchOrders} disabled={loading} aria-label="Refresh orders">
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
            </Button>
          <div className="flex w-full flex-wrap items-center justify-between gap-2 lg:w-auto">
            <SegmentedControl
              label="Order layout"
              value={posMode ? 'pos' : 'list'}
              onValueChange={value => setPosMode(value === 'pos')}
              options={[
                { value: 'list', label: <span className="flex items-center gap-2"><List className="h-4 w-4" /> List</span> },
                { value: 'pos', label: <span className="flex items-center gap-2"><ScanLine className="h-4 w-4" /> POS</span> },
              ]}
            />
            <div className="flex items-center gap-1">
            {canCreateOrder && <NewOrderFAB inlineScanner />}
            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileSelect} />
            <Button variant="ghost" aria-label="Import CSV" title="Import CSV" className="h-11 w-11 gap-1.5 p-0 text-xs sm:w-auto sm:px-3" onClick={() => fileInputRef.current?.click()}>
              <Upload className="h-4 w-4" /><span className="hidden sm:inline">Import CSV</span>
            </Button>
            </div>
          </div>
          </div>
        </div>

        {/* Active filter pills */}
        {activeFilterCount > 0 && (
          <div className="mb-2 flex shrink-0 flex-wrap items-center gap-2">
            {channelFilter !== 'all' && (
              <Button variant="secondary" className="min-h-11 gap-2 text-xs" aria-label="Remove channel filter" onClick={() => setChannelFilter('all')}>
                {CHANNEL_CONFIG[channelFilter as SalesChannel]?.label || channelFilter}
                <X className="h-3 w-3" />
              </Button>
            )}
            {paymentFilter !== 'all' && (
              <Button variant="secondary" className="min-h-11 gap-2 text-xs" aria-label="Remove payment filter" onClick={() => setPaymentFilter('all')}>
                {paymentFilter === 'cod' ? 'COD' : 'Prepaid'}
                <X className="h-3 w-3" />
              </Button>
            )}
            {fulfillmentTypeFilter !== 'all' && (
              <Button variant="secondary" className="min-h-11 gap-2 text-xs" aria-label="Remove fulfillment filter" onClick={() => setFulfillmentTypeFilter('all')}>
                {fulfillmentTypeFilter === 'self_ship' ? 'Self Ship' : 'Marketplace'}
                <X className="h-3 w-3" />
              </Button>
            )}
            <Button variant="ghost" className="min-h-11 text-xs" onClick={clearAllFilters}>Clear all</Button>
          </div>
        )}

        {focusView && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Showing</span>
            <Button variant="secondary" className="min-h-9 gap-1.5 rounded-md px-2.5 text-xs font-medium" onClick={clearFocusView} aria-label={`Remove filter: ${FOCUS_VIEWS[focusView].label}`}>
              {FOCUS_VIEWS[focusView].label}
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}

        {/* ─── Status Tabs ─── */}
        <Tabs value={QUEUE_VIEWS.includes(activeTab) ? activeTab : 'open'} onValueChange={value => { setActiveTab(value); setSelectedId(null); }} className="min-w-0">
          <TabsList aria-label="Order queues" className="w-full justify-start">
            {QUEUE_VIEWS.map(key => {
              const view = STATUS_TABS.find(tab => tab.key === key)!;
              return <TabsTrigger key={key} value={key} className="gap-2" onClick={() => { setActiveTab(key); setSelectedId(null); }}>
                {t(view.label)} <span className="text-xs tabular-nums text-muted-foreground">{tabCounts[key] || 0}</span>
              </TabsTrigger>;
            })}
          </TabsList>
        <TabsContent value={QUEUE_VIEWS.includes(activeTab) ? activeTab : 'open'} className="mt-0">

        {/* ─── Queue Summary Bar ─── */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {bulkEligible.length > 0 && <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs">
              <Checkbox aria-label="Select all orders in queue" disabled={updatingId !== null} checked={selectedBulkOrders.length === bulkEligible.length ? true : selectedBulkOrders.length > 0 ? 'indeterminate' : false} onCheckedChange={checked => setBulkIds(checked === true ? new Set(bulkEligible.map(order => order.id)) : new Set())} />
              {t('Select all')}
            </label>}
            <p role="status" className={cn("text-sm font-medium text-foreground", !selectedBulkOrders.length && "sr-only sm:not-sr-only")}>
              {queue.length === 0
                ? t('No orders in view')
                : selectedBulkOrders.length > 0 ? `${selectedBulkOrders.length}/${queue.length} ${t('selected')}` : `${queue.length} ${t(queue.length === 1 ? 'order' : 'orders')}`}
            </p>
            {selectedBulkOrders.length > 0 && bulkAction && (
              <>
                <Button size="sm" className="min-h-11 px-3 text-xs font-bold gap-1" disabled={updatingId !== null} onClick={bulkAdvance}>
                  <CheckCircle2 className="w-3 h-3" />
                  {t(bulkAction.label)} ({selectedBulkOrders.length})
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="min-h-11 px-2 text-xs"
                  onClick={() => setBulkIds(new Set())}
                >
                  {t('Clear')}
                </Button>
              </>
            )}
            {queue.length > 0 && (() => {
              const urgentCount = queue.filter(o => getUrgencyScore(o) <= 1).length;
              return urgentCount > 0 ? (
                <span className="hidden items-center gap-1 text-xs font-medium text-destructive sm:inline-flex">
                  <AlertTriangle className="w-2.5 h-2.5" />
                  {urgentCount} {t('urgent')}
                </span>
              ) : null;
            })()}
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-1">
          <Select value={activeTab} onValueChange={value => { setActiveTab(value); setSelectedId(null); }}>
            <SelectTrigger aria-label="Fulfillment stage" className="h-11 w-auto max-w-full gap-2 border-0 bg-transparent px-2 text-xs shadow-none"><Filter className="h-3 w-3" /><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATUS_TABS.map(stage => <SelectItem key={stage.key} value={stage.key}>{t(stage.label)} ({tabCounts[stage.key] || 0})</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sortMode} onValueChange={v => setSortMode(v as SortMode)}>
            <SelectTrigger aria-label="Sort orders" className="h-11 w-auto gap-1 border-0 px-2 text-xs shadow-none">
              <ArrowUpDown className="w-3 h-3" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="urgency">Urgency</SelectItem>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="oldest">Oldest</SelectItem>
              <SelectItem value="highest">Highest Amount</SelectItem>
            </SelectContent>
          </Select>
          </div>
        </div>

        {/* ─── Main Content: Queue + Detail ─── */}
        <div className={cn('grid min-w-0 items-start gap-4', selectedOrder && !useDetailSheet && 'md:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]')}>
          {/* Queue List */}
          <div aria-busy={loading} className="order-queue min-w-0 overflow-hidden rounded-lg border bg-card" data-pos={posMode}>
            <div aria-hidden="true" className="order-columns">
              <span>Order / customer</span><span>Fulfillment</span><span className="text-right">Total</span><span className="text-right">Next step</span>
            </div>
            {loadError ? (
              <div role="alert" className="flex flex-col items-center gap-3 px-4 py-12 text-center">
                <AlertTriangle className="h-8 w-8 text-destructive" />
                <p className="text-sm">{loadError}</p>
                <Button variant="outline" className="min-h-11" onClick={fetchOrders}><RefreshCw className="h-4 w-4" /> Retry</Button>
              </div>
            ) : loading && orders.length === 0 ? (
              <div className="flex-1">
                <PageLoading label="Loading order queue" variant="order-queue" header={false} rows={6} />
              </div>
            ) : queue.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-16 px-4 text-center">
                <Inbox className="w-10 h-10 text-muted-foreground/40 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">
                  {hasSearchOrFilters ? 'No matching orders' : focusView ? FOCUS_VIEWS[focusView].empty : activeTab === 'all' ? 'No orders yet' : `No ${STATUS_TABS.find(t => t.key === activeTab)?.label.toLowerCase()} orders`}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{hasSearchOrFilters ? 'Try another search or clear your filters.' : focusView ? 'Nothing here needs you right now.' : 'New orders will appear here.'}</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {hasSearchOrFilters && <Button variant="outline" className="min-h-11" onClick={clearAllFilters}>Clear filters</Button>}
                  {focusView && !hasSearchOrFilters && <Button variant="outline" className="min-h-11" onClick={clearFocusView}>View all orders</Button>}
                  {activeTab !== 'all' && <Button variant="outline" className="min-h-11" onClick={() => setActiveTab('all')}>View all orders</Button>}
                  {canCreateOrder && !hasSearchOrFilters && !focusView && activeTab === 'all' && <Button className="min-h-11" onClick={() => navigate('/demo/orders/new')}><Plus className="h-4 w-4" /> New order</Button>}
                </div>
              </div>
            ) : (
              <div>
                <div className="divide-y divide-border">
                  {queue.map(order => {
                    const chCfg = CHANNEL_CONFIG[order.channel] || CHANNEL_CONFIG.in_store;
                    const ChIcon = CHANNEL_ICONS[order.channel] || Package;
                    const sla = getSlaStatus(getNextAction(order) ? order.sla_deadline : null);
                    const urgency = getUrgencyScore(order);
                    const isSelected = order.id === selectedId;
                    const nextAction = getNextAction(order);
                    const ffCfg = FULFILLMENT_CONFIG[order.fulfillment_status];
                    const orderNumber = order.external_channel_order_number || order.order_number;

                    return (
                      <article
                        key={order.id}
                        className={cn(
                          'order-row',
                          isSelected
                            ? 'bg-primary/[0.04] border-l-primary'
                            : 'hover:bg-muted/30 border-l-transparent',
                        )}
                      >
                        {bulkAction && nextAction?.status === bulkAction.status && <label className="order-row-check flex h-11 w-11 cursor-pointer items-center justify-center">
                          <Checkbox aria-label={`Select order ${orderNumber}`} disabled={updatingId !== null} checked={bulkIds.has(order.id)} onCheckedChange={() => toggleBulk(order.id)} />
                        </label>}
                        <button type="button" aria-label={`View order ${orderNumber}`} aria-pressed={isSelected} onClick={() => selectOrder(order.id)} className="order-identity min-w-0 space-y-1 rounded-sm text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-4">
                          <span className="block break-words text-sm font-semibold">{orderNumber}</span>
                          <span className="block truncate text-sm text-muted-foreground">{order.customers?.name || 'Walk-in'}</span>
                          <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><ChIcon className="h-3 w-3" />{chCfg.label}<span aria-hidden="true">·</span>{order.items_count} item{order.items_count !== 1 ? 's' : ''}</span>
                        </button>
                        <div className="order-stage space-y-1.5">
                          <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', order.is_voided ? 'text-muted-foreground' : ['delivered', 'fulfilled'].includes(order.fulfillment_status) ? 'text-emerald-700' : 'text-foreground')}>
                            <span className={cn('h-1.5 w-1.5 rounded-full', order.is_voided ? 'bg-muted-foreground' : ['delivered', 'fulfilled'].includes(order.fulfillment_status) ? 'bg-emerald-600' : nextAction ? 'bg-primary' : 'bg-amber-600')} />
                            {order.is_voided ? 'Voided' : ffCfg?.label || order.fulfillment_status?.replace(/_/g, ' ') || 'Unfulfilled'}
                          </span>
                          <span className={cn('flex items-center gap-1 text-xs', nextAction && urgency <= 1 ? 'font-medium text-destructive' : 'text-muted-foreground')}>
                            {nextAction && urgency <= 1 && <Clock className="h-3 w-3" />} {nextAction && order.sla_deadline ? sla.label : timeAgo(order.created_at)}
                          </span>
                          {!order.is_voided && PRE_DISPATCH_STATUSES.includes(order.fulfillment_status) && rtoRisk(order, historyOf(order)).level === 'high' && <span className="flex items-center gap-1 text-xs text-destructive"><AlertTriangle className="h-3 w-3" />RTO risk</span>}
                        </div>
                        <div className="order-amount text-right">
                          <span className="block text-sm font-semibold tabular-nums">{formatCurrency(Number(order.total))}</span>
                          <span className="text-xs text-muted-foreground">{order.payment_type === 'cod' ? 'COD' : 'Prepaid'}</span>
                        </div>
                        <div className="order-action flex justify-end">
                          {nextAction ? (
                          <Button
                            size="sm"
                            variant={posMode ? 'default' : 'outline'}
                            className={cn('min-h-11 gap-2 px-3 text-xs', posMode && 'min-h-12 w-full text-sm')}
                            disabled={updatingId !== null}
                            onClick={() => updateStatus(order.id, nextAction.status)}
                          >
                            {updatingId === order.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <nextAction.icon className="h-4 w-4" />}
                            {updatingId === order.id ? t('Updating...') : t(nextAction.label)}
                          </Button>
                          ) : <Button variant="ghost" className="min-h-11 text-xs" onClick={() => selectOrder(order.id)}>Details <ChevronRight className="h-4 w-4" /></Button>}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Detail Panel (Desktop only) */}
          {!useDetailSheet && selectedOrder && (
            <aside ref={detailPanelRef} aria-label="Selected order" style={{ maxHeight: 'var(--detail-height, calc(100dvh - 26rem))' }} className="sticky top-20 flex min-h-0 min-w-0 flex-col overflow-hidden rounded-lg border bg-card">
              <div className="flex items-center justify-between border-b px-4 py-1">
                <h2 className="text-sm font-medium">Order details</h2>
                <Button size="icon" variant="ghost" className="h-11 w-11" aria-label="Close order details" title="Close order details" onClick={() => setSelectedId(null)}><X className="h-4 w-4" /></Button>
              </div>
              {renderDetailPanel()}
            </aside>
          )}
        </div>

        </TabsContent>
        </Tabs>
        {/* Mobile Detail Sheet */}
        {useDetailSheet && (
          <Sheet open={!!selectedOrder} onOpenChange={open => { if (!open) setSelectedId(null); }}>
            <SheetContent side="bottom" className="flex h-[min(42rem,85dvh)] max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 [&>button]:h-11 [&>button]:w-11">
              <SheetHeader className="shrink-0 border-b px-4 py-4 pr-16 text-left">
                <SheetTitle className="text-base">Order Details</SheetTitle>
                <SheetDescription className="sr-only">Review the selected order and update its fulfillment status.</SheetDescription>
              </SheetHeader>
              {renderDetailPanel()}
            </SheetContent>
          </Sheet>
        )}

        {/* Decline Dialog */}
        <Dialog open={declineDialogOpen} onOpenChange={setDeclineDialogOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader><DialogTitle>Decline Order</DialogTitle><DialogDescription>This order will move to Issues. You can add a reason below.</DialogDescription></DialogHeader>
            <div className="space-y-3">
              <Label htmlFor="decline-reason" className="text-xs">Reason (optional)</Label>
              <Input id="decline-reason" value={declineReason} onChange={e => setDeclineReason(e.target.value)} placeholder="Out of stock, etc." className="h-11 text-base" />
              <div className="flex justify-end gap-2">
                <Button variant="outline" className="min-h-11" disabled={updatingId !== null} onClick={() => setDeclineDialogOpen(false)}>Cancel</Button>
                <Button variant="destructive" className="min-h-11" disabled={updatingId !== null} onClick={handleDecline}>{updatingId ? 'Declining...' : 'Decline Order'}</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* CSV Import Dialog */}
        <Dialog open={showCSVDialog} onOpenChange={setShowCSVDialog}>
          <DialogContent className="max-w-lg">
            <DialogHeader><DialogTitle>Import Orders from CSV</DialogTitle><DialogDescription>Review the import before adding orders to the queue.</DialogDescription></DialogHeader>
            {csvErrors.length > 0 && (
              <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3">
                <p className="text-sm font-medium text-destructive">Errors:</p>
                {csvErrors.map((e, i) => <p key={i} className="text-xs text-muted-foreground">{e}</p>)}
              </div>
            )}
            <p className="text-sm text-muted-foreground">{csvPreview.length} orders ready to import</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCSVDialog(false)}>Cancel</Button>
              <Button onClick={handleImportCSV} disabled={importing || csvPreview.length === 0}>
                {importing ? 'Importing...' : `Import ${csvPreview.length} Orders`}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
