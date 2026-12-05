import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { MOBILE_PRIMARY, NAV_ITEMS, can, isActivePath, type NavEntry } from '@/config/navigation';
import { useWorkspace } from '@/hooks/useWorkspace';

/** Short labels for the bottom bar, where "NDR" means nothing at a glance. */
const SHORT: Record<string, string> = { '/demo/ndr': 'Deliveries', '/demo/inventory': 'Stock' };

export function SellerOSBottomNav() {
  const { t } = useTranslation();
  const location = useLocation();
  const { role } = useAuth();
  const { summary } = useWorkspace();
  const canCreate = can(role, '/demo/orders/new');

  // Up to four destinations this role can open, with "new order" in the middle.
  const items = MOBILE_PRIMARY
    .map(path => NAV_ITEMS.find(item => item.path === path))
    .filter((item): item is NavEntry => !!item && can(role, item.path))
    .slice(0, canCreate ? 4 : 5);
  const split = canCreate ? Math.ceil(items.length / 2) : items.length;

  const link = (item: NavEntry) => {
    const active = isActivePath(item, location.pathname);
    const count = item.badge?.group ? summary.byGroup[item.badge.group] : (item.badge?.kinds || []).reduce((sum, kind) => sum + summary.byKind[kind], 0);
    const label = SHORT[item.path] || item.label;
    return (
      <NavLink
        key={item.path}
        to={item.path}
        end={item.exact}
        aria-label={count > 0 ? `${t(label)}, ${count} ${count === 1 ? 'needs' : 'need'} attention` : t(label)}
        aria-current={active ? 'page' : undefined}
        className="group flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <span className="relative">
          <item.icon className={cn('h-[22px] w-[22px]', active ? 'text-primary' : 'text-muted-foreground')} strokeWidth={active ? 1.9 : 1.6} />
          {count > 0 && <span aria-hidden="true" className="absolute -right-1.5 -top-0.5 h-2 w-2 rounded-full border-2 border-background bg-primary" />}
        </span>
        <span className={cn('max-w-full truncate text-[11px] leading-4', active ? 'font-medium text-foreground' : 'text-muted-foreground')}>{t(label)}</span>
      </NavLink>
    );
  };

  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/92 pb-safe backdrop-blur-xl md:hidden">
      <div className="flex h-[60px] items-stretch px-1">
        {items.slice(0, split).map(link)}
        {canCreate && (
          <NavLink to="/demo/orders/new" aria-label={t('New order')} className="flex w-16 shrink-0 items-center justify-center focus-visible:outline-none">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform active:scale-95">
              <Plus className="h-5 w-5" strokeWidth={2} />
            </span>
          </NavLink>
        )}
        {items.slice(split).map(link)}
      </div>
    </nav>
  );
}
