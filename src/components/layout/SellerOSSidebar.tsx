import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ShoppingCart, Boxes, LayoutGrid, MessageSquareWarning, IndianRupee,
  TrendingUp, Link2, UserCog, Store, Settings,
  ChevronLeft, BarChart3, Bot, UserCheck, Package, Truck, Users,
  RotateCcw, PackageCheck, AlertTriangle,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebar } from '@/contexts/SidebarContext';
import { StoreSwitcher } from './StoreSwitcher';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { brand } from '@/config/brand';
import { BrandMark } from '@/components/BrandMark';

interface NavItem {
  icon: React.ElementType;
  label: string;
  path: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const primaryNav: NavItem[] = [
  { icon: LayoutGrid, label: 'Hub', path: '/demo/dashboard' },
  { icon: ShoppingCart, label: 'Orders', path: '/demo/orders' },
  { icon: Package, label: 'Catalogue', path: '/demo/catalogue' },
  { icon: Boxes, label: 'Inventory', path: '/demo/inventory' },
  { icon: Users, label: 'Customers', path: '/demo/customers' },
];

const secondaryGroups: NavGroup[] = [
  {
    label: 'Operations',
    items: [
      { icon: Truck, label: 'Fulfillment', path: '/demo/fulfillment' },
      { icon: PackageCheck, label: 'Shipping', path: '/demo/shipping' },
      { icon: AlertTriangle, label: 'NDR', path: '/demo/ndr' },
      { icon: RotateCcw, label: 'Returns', path: '/demo/returns' },
    ],
  },
  {
    label: 'Business',
    items: [
      { icon: IndianRupee, label: 'Finance', path: '/demo/finance' },
      { icon: BarChart3, label: 'Analytics', path: '/demo/analytics' },
      { icon: TrendingUp, label: 'Growth', path: '/demo/growth' },
      { icon: MessageSquareWarning, label: 'Feedback', path: '/demo/feedback' },
      { icon: Bot, label: 'AI Coach', path: '/demo/ai-coach' },
    ],
  },
  {
    label: 'Admin',
    items: [
      { icon: UserCog, label: 'Employees', path: '/demo/employees' },
      { icon: Store, label: 'Stores', path: '/demo/admin' },
      { icon: UserCheck, label: 'Approvals', path: '/demo/admin/approvals' },
      { icon: Link2, label: 'Channels', path: '/demo/channels' },
      { icon: Settings, label: 'Settings', path: '/demo/settings' },
    ],
  },
];

const roleAccess: Record<string, string[]> = {
  admin: ['*'],
  manager: ['/demo/dashboard', '/demo/orders', '/demo/fulfillment', '/demo/shipping', '/demo/ndr', '/demo/catalogue', '/demo/inventory', '/demo/returns', '/demo/customers', '/demo/employees', '/demo/analytics', '/demo/ai-coach', '/demo/feedback', '/demo/growth'],
  sales: ['/demo/dashboard', '/demo/orders', '/demo/fulfillment', '/demo/catalogue', '/demo/customers', '/demo/returns', '/demo/ai-coach', '/demo/feedback', '/demo/growth'],
  operations: ['/demo/dashboard', '/demo/orders', '/demo/fulfillment', '/demo/shipping', '/demo/ndr', '/demo/catalogue', '/demo/inventory', '/demo/returns', '/demo/feedback'],
  finance: ['/demo/dashboard', '/demo/analytics', '/demo/finance'],
  viewer: ['/demo/dashboard'],
};

function canAccess(role: string | null, path: string): boolean {
  if (!role) return false;
  const allowed = roleAccess[role];
  if (!allowed) return false;
  if (allowed.includes('*')) return true;
  return allowed.includes(path);
}

export function SellerOSSidebar() {
  const { t } = useTranslation();
  const location = useLocation();
  const { role } = useAuth();
  const { collapsed, toggle } = useSidebar();
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    if (role !== 'admin') return;
    const fetch = async () => {
      const { count } = await supabase
        .from('user_roles')
        .select('*', { count: 'exact', head: true })
        .eq('is_approved', false);
      setPendingCount(count || 0);
    };
    fetch();
  }, [role]);

  const isActive = (path: string) => {
    if (path === '/demo/orders') return location.pathname === '/demo/orders' || location.pathname.startsWith('/demo/orders/');
    if (path === '/demo/dashboard' || path === '/demo/admin') return location.pathname === path;
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const renderItem = (item: NavItem) => {
    const active = isActive(item.path);
    const showBadge = item.path === '/demo/admin/approvals' && pendingCount > 0;

    const link = (
      <NavLink
        key={item.path}
        to={item.path}
        end={item.path === '/demo/dashboard' || item.path === '/demo/admin'}
        aria-label={item.label}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative flex min-h-9 items-center rounded-md text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          active
            ? 'bg-[#eeeafa] text-[#4c35c5] hover:bg-[#eeeafa] hover:text-[#4c35c5]'
            : 'text-[#606169] hover:bg-[#eeeef1] hover:text-[#18181b]',
          collapsed ? 'justify-center px-0' : 'justify-start gap-2.5 px-3',
        )}
      >
        <item.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2 : 1.7} />
        {!collapsed && <span className="truncate">{t(item.label)}</span>}
        {showBadge && (
          <span className={cn(
            'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-bold',
            collapsed ? 'absolute -right-1 -top-1 bg-[#17191c] text-white' : 'ml-auto bg-white/20 text-current'
          )}>
            {pendingCount > 9 ? '9+' : pendingCount}
          </span>
        )}
      </NavLink>
    );

    return (
      <Tooltip key={item.path} delayDuration={0}>
        <TooltipTrigger asChild><div className="relative">{link}</div></TooltipTrigger>
        <TooltipContent side="right" className="font-medium">{t(item.label)}</TooltipContent>
      </Tooltip>
    );
  };

  return (
    <aside className={cn(
      'fixed left-0 top-0 z-40 flex h-dvh flex-col border-r border-border bg-[#fafafa]',
      collapsed ? 'w-[76px]' : 'w-60',
    )}>
      {/* Logo */}
      <div className={cn(
        'flex h-16 shrink-0 items-center px-4',
        collapsed ? 'justify-center' : 'justify-between gap-3'
      )}>
        {collapsed ? (
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggle}
                aria-label="Expand navigation"
                className="flex h-11 w-11 items-center justify-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
              >
                <BrandMark className="h-11 w-11" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">Expand</TooltipContent>
          </Tooltip>
        ) : (
          <>
            <div className="flex min-w-0 items-center gap-3">
              <BrandMark className="h-8 w-8" />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold leading-5 text-foreground">{brand.name}</p>
                <p className="truncate text-[11px] text-muted-foreground">Seller workspace</p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggle}
              aria-label="Collapse navigation"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>

      {/* Store Switcher */}
      <div className={cn(
        'shrink-0',
        collapsed ? 'px-3 pb-3' : 'px-4 pb-4'
      )}>
        <StoreSwitcher collapsed={collapsed} />
      </div>

      {/* Primary Nav */}
      <nav aria-label="Workspace navigation" className="flex-1 space-y-5 overflow-y-auto px-3 pb-5 scrollbar-thin">
        <div>
          {!collapsed && <p className="px-3 pb-2 text-[11px] font-medium text-muted-foreground">Workspace</p>}
          <div className="space-y-0.5">
            {primaryNav.filter(i => canAccess(role, i.path)).map(renderItem)}
          </div>
        </div>

        {/* Secondary */}
        {secondaryGroups.map((group) => {
          const visible = group.items.filter(i => canAccess(role, i.path));
          if (visible.length === 0) return null;
          return (
            <div key={group.label}>
              {collapsed ? <div className="mx-auto mb-3 h-px w-6 bg-border" /> : <p className="px-3 pb-2 text-[11px] font-medium text-muted-foreground">{t(group.label)}</p>}
              <div className="space-y-0.5">
                {visible.map(renderItem)}
              </div>
            </div>
          );
        })}
      </nav>

      {!collapsed && <div className="flex shrink-0 items-center gap-2 border-t border-border px-6 py-4 text-xs text-muted-foreground"><span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />{t(role || 'Workspace')} workspace</div>}
    </aside>
  );
}
