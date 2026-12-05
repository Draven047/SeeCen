import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SearchInput } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Package, Edit2, Plus, ChevronDown, Minus, ToggleLeft, ToggleRight, Search, Image as ImageIcon, PackagePlus, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useIsMobile } from '@/hooks/use-mobile';
import { useStore } from '@/contexts/StoreContext';
import { PageLoading } from '@/components/ui/page-loading';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { isLowStock } from '@/lib/workQueue';

interface Store { id: string; name: string; }
interface ProductOption { id: string; name: string; base_price: number; category: string; brand: string | null; }

interface StockRequest {
  id: string;
  product_id: string | null;
  cigar_id: string | null;
  quantity_requested: number;
  status: string;
  created_at: string;
  product?: { name: string } | null;
}

interface InventoryItem {
  id: string;
  quantity: number;
  min_stock_level: number | null;
  store_id: string;
  cigar_id: string;
  product_id: string | null;
  variant_id: string | null;
  cigar: { id: string; name: string; price: number } | null;
  product: { id: string; name: string; base_price: number; category: string; brand: string | null; image_urls: string[] | null } | null;
  variant: { id: string; color: string | null; size: string | null; sku: string | null } | null;
}

export default function InventoryManagement() {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  const { currentStore } = useStore();
  const [stores, setStores] = useState<Store[]>([]);
  const [selectedStore, setSelectedStore] = useState(currentStore?.id || '');
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [editDialog, setEditDialog] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [editQty, setEditQty] = useState(0);
  const [editMin, setEditMin] = useState(10);
  const [search, setSearch] = useState('');
  // The stock filter lives in the URL (?filter=low | out) so the Hub can link
  // straight to the products it counted.
  const [searchParams, setSearchParams] = useSearchParams();
  const filterParam = searchParams.get('filter');
  const stockFilter: 'all' | 'low' | 'out' = filterParam === 'low' || filterParam === 'out' ? filterParam : 'all';
  const setStockFilter = (value: 'all' | 'low' | 'out') => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (value === 'all') next.delete('filter'); else next.set('filter', value);
      return next;
    }, { replace: true });
  };
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState<string | null>(null);
  const [addProductId, setAddProductId] = useState('');
  const [stockRequests, setStockRequests] = useState<StockRequest[]>([]);

  useEffect(() => { fetchStores(); fetchProducts(); }, []);
  // Follow the store chosen in the workspace, so this page shows the same store as the Hub.
  useEffect(() => { if (currentStore?.id) setSelectedStore(currentStore.id); }, [currentStore?.id]);
  useEffect(() => { if (selectedStore) { fetchInventory(); fetchStockRequests(); } }, [selectedStore]);

  useEffect(() => {
    if (!selectedStore) return;
    const channel = supabase
      .channel(`inventory-${selectedStore}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'store_inventory', filter: `store_id=eq.${selectedStore}` }, () => { fetchInventory(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [selectedStore]);

  const fetchStores = async () => {
    const { data } = await supabase.from('stores').select('*').order('name');
    setStores(data || []);
    if (data && data.length > 0) {
      setSelectedStore(selected => data.some(store => store.id === selected) ? selected : data[0].id);
    }
    if (!data?.length) setLoading(false);
  };

  const fetchProducts = async () => {
    const { data } = await supabase.from('products').select('id, name, base_price, category, brand').eq('is_active', true).order('name');
    setProducts(data || []);
  };

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('store_inventory')
      .select('*, cigar:cigars(id, name, price), product:products(id, name, base_price, category, brand, image_urls), variant:product_variants(id, color, size, sku)')
      .eq('store_id', selectedStore);
    setInventory((data as unknown as InventoryItem[]) || []);
    setLoading(false);
  }, [selectedStore]);

  const fetchStockRequests = useCallback(async () => {
    const { data } = await supabase
      .from('stock_requests')
      .select('*, product:products(name)')
      .eq('store_id', selectedStore)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    setStockRequests((data as unknown as StockRequest[]) || []);
  }, [selectedStore]);

  const requestStock = async (item: InventoryItem) => {
    const productId = item.product_id || item.cigar_id;
    const min = item.min_stock_level || 10;
    const quantity = Math.max(min * 2 - item.quantity, min);
    const { error } = await supabase.from('stock_requests').insert({
      store_id: selectedStore,
      product_id: productId,
      cigar_id: productId,
      quantity_requested: quantity,
      status: 'pending',
    });
    if (error) toast.error('Failed to raise stock request');
    else { toast.success(`Requested ${quantity} × ${getItemName(item)}`); fetchStockRequests(); }
  };

  const receiveStockRequest = async (request: StockRequest) => {
    const productId = request.product_id || request.cigar_id;
    const row = inventory.find(i => (i.product_id || i.cigar_id) === productId);
    if (!row) { toast.error('No inventory row for this product'); return; }
    const [invRes, reqRes] = await Promise.all([
      supabase.from('store_inventory').update({ quantity: row.quantity + request.quantity_requested }).eq('id', row.id),
      supabase.from('stock_requests').update({ status: 'received' }).eq('id', request.id),
    ]);
    if (invRes.error || reqRes.error) toast.error('Failed to receive stock');
    else { toast.success(`Received ${request.quantity_requested} units into stock`); fetchInventory(); fetchStockRequests(); }
  };

  const cancelStockRequest = async (request: StockRequest) => {
    const { error } = await supabase.from('stock_requests').update({ status: 'cancelled' }).eq('id', request.id);
    if (error) toast.error('Failed to cancel request');
    else { toast.success('Request cancelled'); fetchStockRequests(); }
  };

  const hasPendingRequest = (item: InventoryItem) =>
    stockRequests.some(r => (r.product_id || r.cigar_id) === (item.product_id || item.cigar_id));

  const addProductToInventory = async (productId: string) => {
    if (!productId) return;
    const { error } = await supabase.from('store_inventory').insert({
      store_id: selectedStore, cigar_id: productId, product_id: productId, quantity: 0, min_stock_level: 10,
    });
    if (error) {
      if (error.code === '23505') toast.error('Product already exists in this store');
      else toast.error('Failed to add product');
    } else {
      toast.success('Product added to inventory');
      setAddProductId('');
      fetchInventory();
    }
  };

  const updateInventory = async () => {
    if (!editItem) return;
    const { error } = await supabase.from('store_inventory').update({ quantity: editQty, min_stock_level: editMin }).eq('id', editItem.id);
    if (error) toast.error('Failed to update inventory');
    else { toast.success('Inventory updated'); setEditDialog(false); fetchInventory(); }
  };

  const quickToggle = async (item: InventoryItem) => {
    const newQty = item.quantity > 0 ? 0 : (item.min_stock_level || 10);
    const { error } = await supabase.from('store_inventory').update({ quantity: newQty }).eq('id', item.id);
    if (error) toast.error('Failed to update');
    else { toast.success(newQty > 0 ? 'Marked available' : 'Marked unavailable'); fetchInventory(); }
  };

  const bulkToggleCategory = async (category: string, items: InventoryItem[]) => {
    setBulkLoading(category);
    const allAvailable = items.every(i => i.quantity > 0);
    try {
      await Promise.all(items.map(item => {
        const targetQty = allAvailable ? 0 : (item.quantity > 0 ? item.quantity : (item.min_stock_level || 10));
        return supabase.from('store_inventory').update({ quantity: targetQty }).eq('id', item.id);
      }));
      toast.success(allAvailable ? `All ${category} marked unavailable` : `All ${category} marked available`);
      fetchInventory();
    } catch { toast.error('Bulk update failed'); }
    setBulkLoading(null);
  };

  const openEditDialog = (item: InventoryItem) => {
    setEditItem(item);
    setEditQty(item.quantity);
    setEditMin(item.min_stock_level || 10);
    setEditDialog(true);
  };

  const getItemName = (item: InventoryItem) => {
    const base = item.product?.name || item.cigar?.name || 'Unknown';
    if (item.variant) {
      const parts = [item.variant.color, item.variant.size].filter(Boolean);
      return parts.length > 0 ? `${base} — ${parts.join(' / ')}` : base;
    }
    return base;
  };
  const getItemPrice = (item: InventoryItem) => item.product?.base_price || item.cigar?.price || 0;
  const getItemCategory = (item: InventoryItem) => item.product?.category || 'Uncategorised';
  const getItemBrand = (item: InventoryItem) => item.product?.brand || '—';
  const getItemImage = (item: InventoryItem) => item.product?.image_urls?.[0] || null;
  const getItemSku = (item: InventoryItem) => item.variant?.sku || '—';

  const existingProductIds = new Set(inventory.map(i => i.product_id || i.cigar_id));
  const availableProducts = products.filter(p => !existingProductIds.has(p.id));

  const filtered = inventory.filter(item => {
    const matchSearch = getItemName(item).toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (stockFilter === 'low') return isLowStock(item);
    if (stockFilter === 'out') return item.quantity <= 0;
    return true;
  });

  const grouped = filtered.reduce<Record<string, InventoryItem[]>>((acc, item) => {
    const cat = getItemCategory(item);
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  const categories = Object.keys(grouped).sort();

  const toggleCategory = (cat: string) => {
    setCollapsedCategories(prev => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  // One low-stock rule for the whole app: at or below the minimum, or sold out.
  const getStockBadge = (item: InventoryItem) => {
    if (item.quantity <= 0) return { label: 'Out of Stock', class: 'bg-destructive/10 text-destructive' };
    if (isLowStock(item)) return { label: `Low (${item.quantity})`, class: 'bg-warning/10 text-warning' };
    return { label: `${item.quantity} in stock`, class: 'bg-success/10 text-success' };
  };

  const totalAvailable = inventory.filter(i => i.quantity > 0).length;
  const totalOut = inventory.filter(i => i.quantity <= 0).length;
  const totalLow = inventory.filter(isLowStock).length;

  const stockFilterOptions = [
    { key: 'all' as const, label: t('All'), count: inventory.length },
    { key: 'low' as const, label: t('Low Stock'), count: totalLow },
    { key: 'out' as const, label: t('Out of Stock'), count: totalOut },
  ];

  return (
    <div className="space-y-4">
      <div className="page-heading flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{t('Inventory')}</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{t('Manage stock levels · Live sync')}</p>
        </div>
        <Select value={selectedStore || undefined} onValueChange={setSelectedStore}>
          <SelectTrigger aria-label="Inventory store" className="h-11 w-full bg-card sm:w-52"><SelectValue placeholder="Select store" /></SelectTrigger>
          <SelectContent>{stores.map(store => <SelectItem key={store.id} value={store.id}>{store.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      {selectedStore && (
        <Tabs value={stockFilter} onValueChange={value => setStockFilter(value as typeof stockFilter)} className="space-y-4">
          {/* Summary cards */}
          <div className="grid grid-cols-3 divide-x border-y bg-card">
            <div className="p-4">
              <p className="text-xs text-muted-foreground">{t('Available')}</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums">{loading ? '—' : totalAvailable}</p>
            </div>
            <div className="p-4">
              <p className="text-xs text-muted-foreground">{t('Low stock')}</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-amber-700">{loading ? '—' : totalLow}</p>
            </div>
            <div className="p-4">
              <p className="text-xs text-muted-foreground">{t('Out of stock')}</p>
              <p className="mt-2 text-2xl font-semibold tabular-nums text-destructive">{loading ? '—' : totalOut}</p>
            </div>
          </div>

          {/* Search + Filters */}
          <div className="space-y-3">
            <SearchInput
              aria-label="Search inventory"
              placeholder="Search products..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-11 bg-card"
            />

            <TabsList aria-label="Stock availability" className="w-full justify-start">
              {stockFilterOptions.map(opt => (
                <TabsTrigger
                  key={opt.key}
                  value={opt.key}
                  className="gap-2"
                >
                  {opt.label} <span className="text-xs tabular-nums text-muted-foreground">{opt.count}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* Add product to inventory */}
          {availableProducts.length > 0 && (
            <div className="flex gap-2">
              <Select value={addProductId} onValueChange={setAddProductId}>
                <SelectTrigger aria-label="Product to add to inventory" className="min-w-0 flex-1 h-11">
                  <SelectValue placeholder="Add product to inventory..." />
                </SelectTrigger>
                <SelectContent>
                  {availableProducts.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name} — ₹{p.base_price}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" className="h-11 shrink-0" disabled={!addProductId} onClick={() => addProductToInventory(addProductId)}>
                <Plus className="w-4 h-4 mr-1" /> Add
              </Button>
            </div>
          )}

          {/* Pending stock requests */}
          {stockRequests.length > 0 && (
            <section className="border-y py-4">
              <div className="flex items-center gap-2 mb-3">
                <PackagePlus className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-semibold">Incoming stock requests ({stockRequests.length})</h3>
              </div>
              <div className="space-y-2">
                {stockRequests.map(request => (
                  <div key={request.id} className="flex flex-wrap items-center gap-3 border-b py-2 last:border-b-0">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{request.product?.name || 'Product'}</p>
                      <p className="text-xs text-muted-foreground">{request.quantity_requested} units requested</p>
                    </div>
                    <Button size="sm" className="h-11 gap-1 px-3 text-xs" onClick={() => receiveStockRequest(request)}>
                      <Check className="w-3.5 h-3.5" /> {t('Mark received')}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-11 w-11 p-0 text-muted-foreground" onClick={() => cancelStockRequest(request)} aria-label="Cancel request">
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <TabsContent value={stockFilter}>
          {loading ? (
            <PageLoading variant="inventory-rows" header={false} label="Loading inventory" />
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <Package className="w-12 h-12 text-muted-foreground mx-auto mb-3 opacity-50" />
              <p className="text-muted-foreground text-sm">
                {search ? 'No products match your search' : stockFilter !== 'all' ? 'No products in this filter' : 'No inventory items yet'}
              </p>
            </div>
          ) : isMobile ? (
            /* Mobile: Collapsible card layout */
            <div className="space-y-2">
              {categories.map(cat => {
                const items = grouped[cat];
                const isOpen = !collapsedCategories.has(cat);
                const catAvailable = items.filter(i => i.quantity > 0).length;
                const allAvailable = items.every(i => i.quantity > 0);

                return (
                  <Collapsible key={cat} open={isOpen} onOpenChange={() => toggleCategory(cat)}>
                    <div className="flex flex-wrap items-center border-b bg-muted/40">
                      <CollapsibleTrigger asChild>
                        <button className="flex-1 flex items-center justify-between px-4 py-3 hover:bg-muted/50 transition-colors min-h-[48px]">
                          <div className="flex items-center gap-2">
                            <ChevronDown className={cn('w-4 h-4 text-muted-foreground transition-transform', !isOpen && '-rotate-90')} />
                            <span className="font-semibold text-sm">{cat}</span>
                            <span className="text-xs text-muted-foreground">({items.length})</span>
                          </div>
                          <span className="text-xs text-muted-foreground">{catAvailable}/{items.length} available</span>
                        </button>
                      </CollapsibleTrigger>
                      <Button variant="ghost" size="sm" className="h-10 px-3 mr-1 gap-1.5 text-xs shrink-0" disabled={bulkLoading === cat} onClick={(e) => { e.stopPropagation(); bulkToggleCategory(cat, items); }}>
                        {allAvailable ? <><ToggleRight className="w-4 h-4" /> All Off</> : <><ToggleLeft className="w-4 h-4" /> All On</>}
                      </Button>
                    </div>
                    <CollapsibleContent>
                      <div className="divide-y border-b bg-card">
                        {items.map(item => {
                          const isAvailable = item.quantity > 0;
                          const badge = getStockBadge(item);
                          const img = getItemImage(item);

                          return (
                            <div key={item.id} className="grid grid-cols-[40px_minmax(0,1fr)] items-center gap-3 p-4">
                              {img ? (
                                <img src={img} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0" />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                                  <ImageIcon className="w-4 h-4 text-muted-foreground" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <p className={cn('text-sm font-medium', !isAvailable && 'text-muted-foreground')}>{getItemName(item)}</p>
                                <p className="text-xs text-muted-foreground">₹{getItemPrice(item).toLocaleString('en-IN')}</p>
                              </div>
                              <div className="col-span-2 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <Switch aria-label={`Availability of ${getItemName(item)}`} checked={isAvailable} onCheckedChange={() => quickToggle(item)} />
                                <span className={cn('rounded-sm px-2 py-1 text-xs font-medium', badge.class)}>{badge.label}</span>
                              </div>
                              <div className="flex items-center gap-1">
                              {isLowStock(item) && (
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-11 w-11 shrink-0 text-primary"
                                  disabled={hasPendingRequest(item)}
                                  onClick={() => requestStock(item)}
                                  aria-label={`Request stock for ${getItemName(item)}`}
                                  title="Request stock"
                                >
                                  <PackagePlus className="w-4 h-4" />
                                </Button>
                              )}
                              <Button variant="ghost" size="icon" className="h-11 w-11 shrink-0" aria-label={`Edit stock for ${getItemName(item)}`} title="Edit stock" onClick={() => openEditDialog(item)}>
                                <Edit2 className="w-4 h-4" />
                              </Button>
                              </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CollapsibleContent>
                  </Collapsible>
                );
              })}
            </div>
          ) : (
            /* Desktop: Table view */
            <div className="glass-card rounded-xl overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12"></TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Brand</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right">Min Level</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(item => {
                    const isAvailable = item.quantity > 0;
                    const badge = getStockBadge(item);
                    const img = getItemImage(item);

                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          {img ? (
                            <img src={img} alt="" className="w-9 h-9 rounded-lg object-cover" />
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center">
                              <ImageIcon className="w-4 h-4 text-muted-foreground" />
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <p className={cn('text-sm font-medium', !isAvailable && 'text-muted-foreground line-through')}>{getItemName(item)}</p>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{getItemCategory(item)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{getItemBrand(item)}</TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">{getItemSku(item)}</TableCell>
                        <TableCell className="text-right text-sm">₹{getItemPrice(item).toLocaleString('en-IN')}</TableCell>
                        <TableCell className="text-right text-sm font-semibold">{item.quantity}</TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">{item.min_stock_level || 10}</TableCell>
                        <TableCell>
                          <span className={cn('text-xs font-semibold px-2 py-1 rounded-full whitespace-nowrap', badge.class)}>{badge.label}</span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Switch aria-label={`Availability of ${getItemName(item)}`} checked={isAvailable} onCheckedChange={() => quickToggle(item)} className="shrink-0" />
                            {isLowStock(item) && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 gap-1 px-2 text-xs text-primary"
                                disabled={hasPendingRequest(item)}
                                onClick={() => requestStock(item)}
                              >
                                <PackagePlus className="w-3.5 h-3.5" />
                                {hasPendingRequest(item) ? t('Requested') : t('Request')}
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" className="h-11 w-11" aria-label={`Edit stock for ${getItemName(item)}`} title="Edit stock" onClick={() => openEditDialog(item)}>
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
          </TabsContent>
        </Tabs>
      )}

      {/* Edit Dialog */}
      <Dialog open={editDialog} onOpenChange={setEditDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Update Stock</DialogTitle>
            <DialogDescription>Set the available quantity and low-stock threshold for this store.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5 py-4">
            <p className="font-medium">{editItem ? getItemName(editItem) : ''}</p>
            <div>
              <label htmlFor="stock-quantity" className="text-sm font-medium text-muted-foreground">Quantity</label>
              <div className="flex items-center gap-3 mt-2">
                <Button variant="outline" size="icon" aria-label="Decrease quantity" className="h-12 w-12 shrink-0" onClick={() => setEditQty(Math.max(0, editQty - 1))}>
                  <Minus className="w-5 h-5" />
                </Button>
                <Input id="stock-quantity" type="number" min="0" value={editQty} onChange={e => setEditQty(Math.max(0, parseInt(e.target.value) || 0))} className="text-center text-lg font-semibold h-12" />
                <Button variant="outline" size="icon" aria-label="Increase quantity" className="h-12 w-12 shrink-0" onClick={() => setEditQty(editQty + 1)}>
                  <Plus className="w-5 h-5" />
                </Button>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              {[0, 5, 10, 25, 50].map(v => (
                <button key={v} onClick={() => setEditQty(v)} className={cn('px-3 py-2 rounded-lg text-sm font-medium transition-colors min-h-[40px]', editQty === v ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80')}>
                  {v}
                </button>
              ))}
            </div>
            <div>
              <label htmlFor="stock-threshold" className="text-sm font-medium text-muted-foreground">Low Stock Alert Level</label>
              <Input id="stock-threshold" type="number" min="0" value={editMin} onChange={e => setEditMin(Math.max(0, parseInt(e.target.value) || 0))} className="mt-2 h-12" />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="h-11" onClick={() => setEditDialog(false)}>Cancel</Button>
            <Button className="h-11" onClick={updateInventory}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
