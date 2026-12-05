// One definition of the workspace's pages: where they live in the navigation,
// who can open them, and what they are called. The sidebar, mobile bars,
// command bar, header title and route guards all read from here.

import {
  IconAnalytics, IconApprovals, IconCatalogue, IconChannels, IconCoach, IconCustomers, IconEmployees,
  IconFeedback, IconFinance, IconFulfillment, IconGrowth, IconHub, IconInventory, IconNdr, IconOrders,
  IconReturns, IconSettings, IconShipping, IconStores, type PhosphorIcon,
} from '@/components/icons';
import type { TaskGroup, TaskKind } from '@/lib/workQueue';

export type Role = 'admin' | 'manager' | 'sales' | 'operations' | 'finance' | 'viewer';
const ALL: Role[] = ['admin', 'manager', 'sales', 'operations', 'finance', 'viewer'];

export interface NavEntry {
  path: string;
  label: string;
  icon: PhosphorIcon;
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
      { path: '/demo/dashboard', label: 'Hub', icon: IconHub, roles: ALL, exact: true },
      { path: '/demo/orders', label: 'Orders', icon: IconOrders, roles: ['admin', 'manager', 'sales', 'operations'], badge: { kinds: ['dispatch', 'cod_confirm'] } },
      { path: '/demo/catalogue', label: 'Catalogue', icon: IconCatalogue, roles: ['admin', 'manager', 'sales', 'operations'] },
      { path: '/demo/inventory', label: 'Inventory', icon: IconInventory, roles: ['admin', 'manager', 'operations'], badge: { group: 'stock' } },
      { path: '/demo/customers', label: 'Customers', icon: IconCustomers, roles: ['admin', 'manager', 'sales'] },
    ],
  },
  {
    label: 'Operations',
    items: [
      { path: '/demo/fulfillment', label: 'Fulfillment', icon: IconFulfillment, roles: ['admin', 'manager', 'sales', 'operations'] },
      { path: '/demo/shipping', label: 'Shipping', icon: IconShipping, roles: ['admin', 'manager', 'operations'] },
      { path: '/demo/ndr', label: 'NDR', icon: IconNdr, roles: ['admin', 'manager', 'operations'], badge: { kinds: ['ndr'] } },
      { path: '/demo/returns', label: 'Returns', icon: IconReturns, roles: ['admin', 'manager', 'sales', 'operations'], badge: { kinds: ['return'] } },
    ],
  },
  {
    label: 'Business',
    items: [
      { path: '/demo/finance', label: 'Finance', icon: IconFinance, roles: ['admin', 'finance'], badge: { group: 'cash' } },
      { path: '/demo/analytics', label: 'Analytics', icon: IconAnalytics, roles: ['admin', 'manager', 'finance'] },
      { path: '/demo/growth', label: 'Growth', icon: IconGrowth, roles: ALL },
      { path: '/demo/feedback', label: 'Feedback', icon: IconFeedback, roles: ALL },
      { path: '/demo/ai-coach', label: 'AI Coach', icon: IconCoach, roles: ['admin', 'sales'] },
    ],
  },
  {
    label: 'Admin',
    items: [
      { path: '/demo/employees', label: 'Employees', icon: IconEmployees, roles: ['admin', 'manager'] },
      { path: '/demo/admin', label: 'Stores', icon: IconStores, roles: ['admin'], exact: true },
      { path: '/demo/admin/approvals', label: 'Approvals', icon: IconApprovals, roles: ['admin'] },
      { path: '/demo/channels', label: 'Channels', icon: IconChannels, roles: ['admin'] },
      { path: '/demo/settings', label: 'Settings', icon: IconSettings, roles: ['admin'] },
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
