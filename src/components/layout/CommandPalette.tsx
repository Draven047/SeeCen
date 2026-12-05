import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from 'next-themes';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Moon, Package, Plus, ShoppingCart, Sun, Users, Zap } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { formatCurrency } from '@/config/brand';
import { useAuth } from '@/contexts/AuthContext';
import { NAV_ITEMS, can } from '@/config/navigation';
import { useWorkspace } from '@/hooks/useWorkspace';
import { useTaskActions } from '@/hooks/useTaskActions';
import { onCommandBarOpen } from '@/lib/commandBar';
import {
  CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator,
} from '@/components/ui/command';

interface LiveResults {
  orders: { id: string; order_number: string | null; total: number | null }[];
  customers: { id: string; name: string | null; phone: string | null }[];
  products: { id: string; name: string | null; sku: string | null }[];
}

const EMPTY_RESULTS: LiveResults = { orders: [], customers: [], products: [] };
const RECENT_KEY = 'seecen-command-recent';

interface Recent { label: string; path: string }
function readRecent(): Recent[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]').slice(0, 4); } catch { return []; }
}

/**
 * The command bar. Mounted once in the shell and opened with ⌘K (or from any
 * search button). It jumps to pages, finds orders, customers and products,
 * and performs the top actions from the work queue without leaving the page.
 */
export function CommandPalette() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LiveResults>(EMPTY_RESULTS);
  const [recent, setRecent] = useState<Recent[]>(readRecent);
  const navigate = useNavigate();
  const { role } = useAuth();
  const { tasks } = useWorkspace();
  const { run } = useTaskActions();
  const { resolvedTheme, setTheme } = useTheme();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(o => !o);
      }
    };
    document.addEventListener('keydown', down);
    const off = onCommandBarOpen(() => setOpen(true));
    return () => { document.removeEventListener('keydown', down); off(); };
  }, []);

  useEffect(() => {
    if (!open || query.trim().length < 2) { setResults(EMPTY_RESULTS); return; }
    const q = query.trim();
    const timer = setTimeout(async () => {
      const [ordersRes, customersRes, productsRes] = await Promise.all([
        can(role, '/demo/orders') ? supabase.from('orders').select('id, order_number, total').ilike('order_number', `%${q}%`).limit(4) : Promise.resolve({ data: [] }),
        can(role, '/demo/customers') ? supabase.from('customers').select('id, name, phone').ilike('name', `%${q}%`).limit(4) : Promise.resolve({ data: [] }),
        can(role, '/demo/catalogue') ? supabase.from('products').select('id, name, sku').ilike('name', `%${q}%`).limit(4) : Promise.resolve({ data: [] }),
      ]);
      setResults({ orders: ordersRes.data || [], customers: customersRes.data || [], products: productsRes.data || [] });
    }, 160);
    return () => clearTimeout(timer);
  }, [query, open, role]);

  const close = () => { setOpen(false); setQuery(''); };

  const go = (path: string, label?: string) => {
    if (label) {
      const next = [{ label, path }, ...recent.filter(item => item.path !== path)].slice(0, 4);
      setRecent(next);
      try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
    }
    close();
    navigate(path);
  };

  const pages = useMemo(() => NAV_ITEMS.filter(item => can(role, item.path)), [role]);
  // The few things worth doing right now, straight from the queue.
  const actions = useMemo(() => tasks.filter(task => task.action.type !== 'link').slice(0, 4), [tasks]);
  const searching = query.trim().length >= 2;
  const dark = resolvedTheme === 'dark';

  return (
    <CommandDialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) setQuery(''); }}>
      <CommandInput placeholder="Search orders, customers, products, or jump to a page" value={query} onValueChange={setQuery} />
      <CommandList className="max-h-[min(60vh,440px)]">
        <CommandEmpty>Nothing matches “{query}”.</CommandEmpty>

        {!searching && actions.length > 0 && (
          <CommandGroup heading="Needs you now">
            {actions.map(task => (
              <CommandItem key={task.id} value={`do ${task.action.label} ${task.ref || ''} ${task.title}`} onSelect={() => { close(); void run(task); }} className="gap-2.5">
                <Zap className="h-4 w-4 text-primary" strokeWidth={1.6} />
                <span className="flex-1 truncate">{task.action.label}<span className="text-muted-foreground"> · {task.ref ? `${task.ref} ` : ''}{task.title}</span></span>
                {task.due && <span className="text-xs text-muted-foreground">{task.due}</span>}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {!searching && recent.length > 0 && (
          <CommandGroup heading="Recent">
            {recent.map(item => (
              <CommandItem key={item.path} value={`recent ${item.label}`} onSelect={() => go(item.path, item.label)} className="gap-2.5">
                <ArrowRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />{item.label}
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results.orders.length > 0 && (
          <CommandGroup heading="Orders">
            {results.orders.map(order => (
              <CommandItem key={order.id} value={`order ${order.order_number || order.id}`} onSelect={() => go(`/demo/orders/${order.id}`, `Order ${order.order_number || ''}`)} className="gap-2.5">
                <ShoppingCart className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                <span className="flex-1 font-mono text-[13px]">{order.order_number || order.id}</span>
                <span className="num text-xs text-muted-foreground">{formatCurrency(Number(order.total || 0))}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results.customers.length > 0 && (
          <CommandGroup heading="Customers">
            {results.customers.map(customer => (
              <CommandItem key={customer.id} value={`customer ${customer.name || customer.id}`} onSelect={() => go(`/demo/customers/${customer.id}`, customer.name || 'Customer')} className="gap-2.5">
                <Users className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                <span className="flex-1">{customer.name}</span>
                <span className="num text-xs text-muted-foreground">{customer.phone}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results.products.length > 0 && (
          <CommandGroup heading="Products">
            {results.products.map(product => (
              <CommandItem key={product.id} value={`product ${product.name || product.id}`} onSelect={() => go(`/demo/catalogue/${product.id}`, product.name || 'Product')} className="gap-2.5">
                <Package className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />
                <span className="flex-1">{product.name}</span>
                <span className="font-mono text-xs text-muted-foreground">{product.sku}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandGroup heading="Actions">
          {can(role, '/demo/orders/new') && (
            <CommandItem value="create new order" onSelect={() => go('/demo/orders/new')} className="gap-2.5">
              <Plus className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />{t('New order')}
            </CommandItem>
          )}
          <CommandItem value={`switch to ${dark ? 'light' : 'dark'} theme appearance`} onSelect={() => { setTheme(dark ? 'light' : 'dark'); close(); }} className="gap-2.5">
            {dark ? <Sun className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} /> : <Moon className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />}
            Switch to {dark ? 'light' : 'dark'} theme
          </CommandItem>
        </CommandGroup>

        <CommandSeparator />
        <CommandGroup heading="Go to">
          {pages.map(page => (
            <CommandItem key={page.path} value={`go to ${page.label}`} onSelect={() => go(page.path)} className="gap-2.5">
              <page.icon className="h-4 w-4 text-muted-foreground" strokeWidth={1.6} />{t(page.label)}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
