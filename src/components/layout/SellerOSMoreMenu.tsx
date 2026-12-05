import { NavLink, useLocation } from 'react-router-dom';
import {
  ShoppingCart, Package, Boxes, Truck, PackageCheck, RotateCcw,
  Users, UserCog, BarChart3, IndianRupee, Store, Link2, Settings,
  Bot, TrendingUp, UserCheck, LayoutGrid,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { StoreSwitcher } from './StoreSwitcher';
import { cn } from '@/lib/utils';
import { CommandPalette } from './CommandPalette';
import { HelpSheet } from './HelpSheet';

interface NavGroup {
  label: string;
  items: { icon: React.ElementType; label: string; path: string }[];
}

const menuGroups: NavGroup[] = [
  {
    label: 'Main',
    items: [
      { icon: LayoutGrid, label: 'Hub', path: '/demo/dashboard' },
      { icon: ShoppingCart, label: 'Orders', path: '/demo/orders' },
      { icon: Boxes, label: 'Inventory', path: '/demo/inventory' },
      { icon: IndianRupee, label: 'Finance', path: '/demo/finance' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { icon: Package, label: 'Catalogue', path: '/demo/catalogue' },
      { icon: Truck, label: 'Fulfillment', path: '/demo/fulfillment' },
      { icon: PackageCheck, label: 'Shipping', path: '/demo/shipping' },
      { icon: RotateCcw, label: 'Returns', path: '/demo/returns' },
    ],
  },
  {
    label: 'Growth & Insights',
    items: [
      { icon: TrendingUp, label: 'Growth', path: '/demo/growth' },
      { icon: BarChart3, label: 'Analytics', path: '/demo/analytics' },
      { icon: Bot, label: 'AI Coach', path: '/demo/ai-coach' },
    ],
  },
  {
    label: 'People',
    items: [
      { icon: Users, label: 'Customers', path: '/demo/customers' },
      { icon: UserCog, label: 'Employees', path: '/demo/employees' },
    ],
  },
  {
    label: 'Admin',
    items: [
      { icon: Store, label: 'Stores', path: '/demo/admin' },
      { icon: UserCheck, label: 'Approvals', path: '/demo/admin/approvals' },
      { icon: Link2, label: 'Channels', path: '/demo/channels' },
      { icon: Settings, label: 'Settings', path: '/demo/settings' },
    ],
  },
];

const roleAccess: Record<string, string[]> = {
  admin: ['*'],
  manager: ['/demo/dashboard', '/demo/orders', '/demo/fulfillment', '/demo/shipping', '/demo/catalogue', '/demo/inventory', '/demo/returns', '/demo/customers', '/demo/employees', '/demo/analytics', '/demo/ai-coach', '/demo/feedback', '/demo/growth'],
  sales: ['/demo/dashboard', '/demo/orders', '/demo/fulfillment', '/demo/catalogue', '/demo/customers', '/demo/returns', '/demo/ai-coach', '/demo/sales-coach', '/demo/feedback', '/demo/growth'],
  operations: ['/demo/dashboard', '/demo/orders', '/demo/fulfillment', '/demo/shipping', '/demo/catalogue', '/demo/inventory', '/demo/returns', '/demo/feedback'],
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

export function SellerOSMoreMenu({ onClose }: { onClose: () => void }) {
  const location = useLocation();
  const { role } = useAuth();

  const isActive = (path: string) => {
    if (path === '/demo/admin' || path === '/demo/dashboard') return location.pathname === path;
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <div className="flex max-h-[min(520px,calc(100dvh-6rem))] flex-col bg-background">
      <div className="border-b border-border bg-white p-4 pr-14">
        <StoreSwitcher collapsed={false} />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto py-3">
        {menuGroups.map((group) => {
          const visible = group.items.filter(i => canAccess(role, i.path));
          if (visible.length === 0) return null;
          return (
            <div key={group.label} className="mb-2 px-3">
              <p className="px-3 pb-2 pt-3 text-[11px] font-medium text-muted-foreground">
                {group.label}
              </p>
              {visible.map((navItem) => (
                <NavLink
                  key={navItem.path}
                  to={navItem.path}
                  end={navItem.path === '/demo/admin' || navItem.path === '/demo/dashboard'}
                  onClick={onClose}
                  className={cn(
                    'mb-1 flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors',
                    isActive(navItem.path)
                      ? 'bg-primary/10 text-primary hover:bg-primary/10'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <navItem.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
                  <span>{navItem.label}</span>
                </NavLink>
              ))}
            </div>
          );
        })}
      </div>
      <div className="flex shrink-0 items-center gap-2 border-t border-black/[0.04] bg-white p-3">
        <CommandPalette />
        <HelpSheet />
      </div>
    </div>
  );
}
