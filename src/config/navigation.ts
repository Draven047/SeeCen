// One definition of the workspace's pages: where they live in the navigation,
// who can open them, and what they are called. The sidebar, mobile bars,
// command bar, header title and route guards all read from here.

import {
  BarChart3, Bot, Boxes, IndianRupee, LayoutGrid, Link2, MessageSquareWarning,
  Package, PackageCheck, RotateCcw, Settings, ShoppingCart, Store, TrendingUp,
  Truck, TriangleAlert, UserCheck, UserCog, Users, type LucideIcon,
} from 'lucide-react';
import type { TaskGroup, TaskKind } from '@/lib/workQueue';

export type Role = 'admin' | 'manager' | 'sales' | 'operations' | 'finance' | 'viewer';
const ALL: Role[] = ['admin', 'manager', 'sales', 'operations', 'finance', 'viewer'];

export interface NavEntry {
  path: string;
  label: string;
  icon: LucideIcon;
  roles: Role[];
  /** Which queue count to show beside the item. */
  badge?: { group?: TaskGroup; kinds?: TaskKind[] };
  /** Only an exact path match marks the item active. */
  exact?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavEntry[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { path: '/demo/dashboard', label: 'Hub', icon: LayoutGrid, roles: ALL, exact: true },
      { path: '/demo/orders', label: 'Orders', icon: ShoppingCart, roles: ['admin', 'manager', 'sales', 'operations'], badge: { kinds: ['dispatch', 'cod_confirm'] } },
      { path: '/demo/catalogue', label: 'Catalogue', icon: Package, roles: ['admin', 'manager', 'sales', 'operations'] },
      { path: '/demo/inventory', label: 'Inventory', icon: Boxes, roles: ['admin', 'manager', 'operations'], badge: { group: 'stock' } },
      { path: '/demo/customers', label: 'Customers', icon: Users, roles: ['admin', 'manager', 'sales'] },
    ],
  },
  {
    label: 'Operations',
    items: [
      { path: '/demo/fulfillment', label: 'Fulfillment', icon: Truck, roles: ['admin', 'manager', 'sales', 'operations'] },
      { path: '/demo/shipping', label: 'Shipping', icon: PackageCheck, roles: ['admin', 'manager', 'operations'] },
      { path: '/demo/ndr', label: 'NDR', icon: TriangleAlert, roles: ['admin', 'manager', 'operations'], badge: { kinds: ['ndr'] } },
      { path: '/demo/returns', label: 'Returns', icon: RotateCcw, roles: ['admin', 'manager', 'sales', 'operations'], badge: { kinds: ['return'] } },
    ],
  },
  {
    label: 'Business',
    items: [
      { path: '/demo/finance', label: 'Finance', icon: IndianRupee, roles: ['admin', 'finance'], badge: { group: 'cash' } },
      { path: '/demo/analytics', label: 'Analytics', icon: BarChart3, roles: ['admin', 'manager', 'finance'] },
      { path: '/demo/growth', label: 'Growth', icon: TrendingUp, roles: ALL },
      { path: '/demo/feedback', label: 'Feedback', icon: MessageSquareWarning, roles: ALL },
      { path: '/demo/ai-coach', label: 'AI Coach', icon: Bot, roles: ['admin', 'sales'] },
    ],
  },
  {
    label: 'Admin',
    items: [
      { path: '/demo/employees', label: 'Employees', icon: UserCog, roles: ['admin', 'manager'] },
      { path: '/demo/admin', label: 'Stores', icon: Store, roles: ['admin'], exact: true },
      { path: '/demo/admin/approvals', label: 'Approvals', icon: UserCheck, roles: ['admin'] },
      { path: '/demo/channels', label: 'Channels', icon: Link2, roles: ['admin'] },
      { path: '/demo/settings', label: 'Settings', icon: Settings, roles: ['admin'] },
    ],
  },
];

export const NAV_ITEMS: NavEntry[] = NAV_GROUPS.flatMap(group => group.items);

/** The phone's bottom bar: the three places a seller lives, around "new order". */
export const MOBILE_PRIMARY = ['/demo/dashboard', '/demo/orders', '/demo/ndr', '/demo/inventory', '/demo/finance'];

/** Routes that exist without a navigation entry. */
const EXTRA_ROLES: Record<string, Role[]> = {
  '/demo/orders/new': ['admin', 'manager', 'sales'],
  '/demo/catalogue/add': ['admin', 'manager', 'operations'],
  '/demo/operations': ['admin', 'manager', 'operations'],
  '/demo/sales-coach': ['admin', 'sales'],
  '/demo/ui-kit': ['admin'],
};

function entryFor(path: string): NavEntry | undefined {
  const clean = path.replace(/\/$/, '') || '/demo/dashboard';
  return NAV_ITEMS.filter(item => clean === item.path || (!item.exact && clean.startsWith(`${item.path}/`)))
    .sort((a, b) => b.path.length - a.path.length)[0];
}

export function rolesFor(path: string): Role[] {
  const clean = path.replace(/\/$/, '');
  return EXTRA_ROLES[clean] || entryFor(clean)?.roles || ALL;
}

export function can(role: string | null | undefined, path: string): boolean {
  if (!role) return false;
  return rolesFor(path).includes(role as Role);
}

export function isActivePath(item: NavEntry, pathname: string): boolean {
  const clean = pathname.replace(/\/$/, '');
  if (item.exact) return clean === item.path;
  return clean === item.path || clean.startsWith(`${item.path}/`);
}

export function pageTitle(pathname: string): string {
  const clean = pathname.replace(/\/$/, '');
  if (clean === '/demo/orders/new') return 'New order';
  return entryFor(clean)?.label || '';
}
