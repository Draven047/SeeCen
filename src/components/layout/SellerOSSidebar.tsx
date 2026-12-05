import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebar } from '@/contexts/SidebarContext';
import { StoreSwitcher } from './StoreSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { supabase } from '@/integrations/supabase/client';
import { brand } from '@/config/brand';
import { BrandMark } from '@/components/BrandMark';
import { NAV_GROUPS, can, isActivePath, type NavEntry } from '@/config/navigation';
import { useWorkspace } from '@/hooks/useWorkspace';
import { preloadPage } from '@/routes/pages';
import { commandKey, openCommandBar } from '@/lib/commandBar';
import type { QueueSummary } from '@/lib/workQueue';

function badgeCount(item: NavEntry, summary: QueueSummary) {
  if (!item.badge) return 0;
  if (item.badge.group) return summary.byGroup[item.badge.group];
  return (item.badge.kinds || []).reduce((sum, kind) => sum + summary.byKind[kind], 0);
}

export function SellerOSSidebar() {
  const { t } = useTranslation();
  const location = useLocation();
  const { role } = useAuth();
  const { collapsed, toggle } = useSidebar();
  const { summary } = useWorkspace();

  const { data: pendingApprovals = 0 } = useQuery({
    queryKey: ['pending-approvals'],
    enabled: role === 'admin',
    staleTime: 60_000,
    queryFn: async () => {
      const { count } = await supabase.from('user_roles').select('*', { count: 'exact', head: true }).eq('is_approved', false);
      return count || 0;
    },
  });

  const renderItem = (item: NavEntry) => {
    const active = isActivePath(item, location.pathname);
    const count = item.path === '/demo/admin/approvals' ? pendingApprovals : badgeCount(item, summary);
    const link = (
      <NavLink
        to={item.path}
        end={item.exact}
        aria-label={count > 0 ? `${t(item.label)}, ${count} ${count === 1 ? 'needs' : 'need'} attention` : t(item.label)}
        aria-current={active ? 'page' : undefined}
        onMouseEnter={() => preloadPage(item.path)}
        onFocus={() => preloadPage(item.path)}
        className={cn(
          'group relative flex h-8 items-center rounded-md text-[13.5px] transition-colors duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          active
            ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
            : 'text-sidebar-foreground hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground',
          collapsed ? 'w-9 justify-center' : 'gap-2.5 px-2.5',
        )}
      >
        <item.icon className={cn('h-4 w-4 shrink-0', active ? 'text-primary' : 'text-sidebar-muted group-hover:text-sidebar-accent-foreground')} strokeWidth={1.6} />
        {!collapsed && <span className="min-w-0 flex-1 truncate">{t(item.label)}</span>}
        {count > 0 && (collapsed
          ? <span aria-hidden="true" className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
          : <span aria-hidden="true" className="num text-[11.5px] font-medium text-sidebar-muted">{count > 99 ? '99+' : count}</span>)}
      </NavLink>
    );
    if (!collapsed) return <div key={item.path}>{link}</div>;
    return (
      <Tooltip key={item.path} delayDuration={150}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent side="right" sideOffset={10}>{t(item.label)}{count > 0 ? ` · ${count}` : ''}</TooltipContent>
      </Tooltip>
    );
  };

  return (
    <aside className={cn(
      'fixed left-0 top-0 z-40 flex h-dvh flex-col overflow-hidden whitespace-nowrap border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out motion-reduce:transition-none',
      collapsed ? 'w-[60px]' : 'w-[232px]',
    )}>
      <div className={cn('flex h-14 shrink-0 items-center', collapsed ? 'justify-center' : 'justify-between pl-4 pr-2.5')}>
        {!collapsed && (
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="h-6 w-6 rounded-md" />
            <span className="truncate text-[15px] font-semibold tracking-tight text-foreground">{brand.name}</span>
          </div>
        )}
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={toggle}
              aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sidebar-muted transition-colors hover:bg-sidebar-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {collapsed ? <PanelLeftOpen className="h-4 w-4" strokeWidth={1.6} /> : <PanelLeftClose className="h-4 w-4" strokeWidth={1.6} />}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right">{collapsed ? 'Expand' : 'Collapse'}</TooltipContent>
        </Tooltip>
      </div>

      <div className={cn('shrink-0 space-y-2 pb-3', collapsed ? 'px-3' : 'px-3')}>
        <StoreSwitcher collapsed={collapsed} />
        <button
          type="button"
          onClick={openCommandBar}
          aria-label={`Search (${commandKey}+K)`}
          className={cn(
            'flex h-8 w-full items-center rounded-md border border-sidebar-border bg-background text-[13px] text-sidebar-muted transition-colors hover:border-border-strong hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            collapsed ? 'justify-center' : 'gap-2 px-2.5',
          )}
        >
          <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={1.8} />
          {!collapsed && <><span className="flex-1 text-left">Search or jump to</span><kbd className="font-mono text-[11px] text-subtle">{commandKey}K</kbd></>}
        </button>
      </div>

      <nav aria-label="Workspace navigation" className={cn('flex-1 space-y-5 overflow-y-auto pb-4 scrollbar-none', collapsed ? 'px-3' : 'px-3')}>
        {NAV_GROUPS.map((group, index) => {
          const visible = group.items.filter(item => can(role, item.path));
          if (visible.length === 0) return null;
          return (
            <div key={group.label}>
              {collapsed
                ? index > 0 && <div className="mx-auto mb-3 h-px w-5 bg-sidebar-border" />
                : index > 0 && <p className="px-2.5 pb-1.5 text-[11.5px] font-medium text-subtle">{t(group.label)}</p>}
              <div className="space-y-px">{visible.map(renderItem)}</div>
            </div>
          );
        })}
      </nav>

      <div className={cn('flex shrink-0 items-center border-t border-sidebar-border py-2', collapsed ? 'justify-center px-2' : 'justify-between px-3')}>
        {!collapsed && <span className="truncate px-1 text-[12px] capitalize text-sidebar-muted">{t(role || 'Workspace')}</span>}
        <ThemeToggle />
      </div>
    </aside>
  );
}
