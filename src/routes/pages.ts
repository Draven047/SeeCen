// Every page is a separate bundle. Keeping the loaders in one map lets the
// navigation warm a page's code before it is clicked.

import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const loaders = {
  Landing: () => import('@/pages/Landing'),
  Auth: () => import('@/pages/Auth'),
  PendingApproval: () => import('@/pages/PendingApproval'),
  NotFound: () => import('@/pages/NotFound'),
  Hub: () => import('@/pages/Hub'),
  Orders: () => import('@/pages/Orders'),
  CreateOrder: () => import('@/pages/CreateOrder'),
  OrderDetail: () => import('@/pages/OrderDetail'),
  Catalogue: () => import('@/pages/Catalogue'),
  AddProduct: () => import('@/pages/AddProduct'),
  ProductDetail: () => import('@/pages/ProductDetail'),
  Inventory: () => import('@/pages/Inventory'),
  Customers: () => import('@/pages/Customers'),
  Customer360: () => import('@/pages/Customer360'),
  Fulfillment: () => import('@/pages/Fulfillment'),
  Shipping: () => import('@/pages/Shipping'),
  Ndr: () => import('@/pages/Ndr'),
  Returns: () => import('@/pages/Returns'),
  Finance: () => import('@/pages/Finance'),
  Analytics: () => import('@/pages/Analytics'),
  Growth: () => import('@/pages/Growth'),
  Feedback: () => import('@/pages/Feedback'),
  AICoachPage: () => import('@/pages/AICoachPage'),
  SalesCoach: () => import('@/pages/SalesCoach'),
  Employees: () => import('@/pages/Employees'),
  AdminPanel: () => import('@/pages/AdminPanel'),
  Approvals: () => import('@/pages/admin/Approvals'),
  Channels: () => import('@/pages/Channels'),
  SettingsPage: () => import('@/pages/Settings'),
  OperationsPanel: () => import('@/pages/OperationsPanel'),
  UIKit: () => import('@/pages/UIKit'),
} as const;

type PageName = keyof typeof loaders;

export const Pages = Object.fromEntries(
  (Object.keys(loaders) as PageName[]).map(name => [name, lazy(loaders[name])]),
) as unknown as Record<PageName, LazyExoticComponent<ComponentType>>;

const BY_PATH: Record<string, PageName> = {
  '/demo/dashboard': 'Hub', '/demo/orders': 'Orders', '/demo/orders/new': 'CreateOrder',
  '/demo/catalogue': 'Catalogue', '/demo/inventory': 'Inventory', '/demo/customers': 'Customers',
  '/demo/fulfillment': 'Fulfillment', '/demo/shipping': 'Shipping', '/demo/ndr': 'Ndr',
  '/demo/returns': 'Returns', '/demo/finance': 'Finance', '/demo/analytics': 'Analytics',
  '/demo/growth': 'Growth', '/demo/feedback': 'Feedback', '/demo/ai-coach': 'AICoachPage',
  '/demo/employees': 'Employees', '/demo/admin': 'AdminPanel', '/demo/admin/approvals': 'Approvals',
  '/demo/channels': 'Channels', '/demo/settings': 'SettingsPage',
};

const warmed = new Set<string>();

/** Fetch a page's code ahead of the click. Safe to call repeatedly. */
export function preloadPage(path: string) {
  const name = BY_PATH[path.split('?')[0]];
  if (!name || warmed.has(name)) return;
  warmed.add(name);
  void loaders[name]().catch(() => warmed.delete(name));
}

/** After first paint, quietly warm the pages a seller opens most. */
export function preloadCommonPages() {
  const run = () => ['/demo/orders', '/demo/ndr', '/demo/finance', '/demo/inventory', '/demo/dashboard'].forEach(preloadPage);
  const idle = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback;
  if (idle) idle(run, { timeout: 3000 }); else setTimeout(run, 1500);
}
