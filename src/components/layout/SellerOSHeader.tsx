import { useStore } from '@/contexts/StoreContext';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { NotificationsDropdown } from './NotificationsDropdown';
import { DemoModeControl } from './DemoModeControl';
import { HelpSheet } from './HelpSheet';
import { brand } from '@/config/brand';
import { BrandMark } from '@/components/BrandMark';
import { useIsMobile } from '@/hooks/use-mobile';
import { Menu, Plus, Search } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { SellerOSMoreMenu } from './SellerOSMoreMenu';
import { StoreStatusDrawer } from './StoreStatusDrawer';
import { can, pageTitle } from '@/config/navigation';
import { openCommandBar } from '@/lib/commandBar';
import { preloadPage } from '@/routes/pages';

export const iconButton = 'relative inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export function SellerOSHeader() {
  const { t } = useTranslation();
  const { currentStore } = useStore();
  const { role } = useAuth();
  const isMobile = useIsMobile();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [storeStatusOpen, setStoreStatusOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [pendingOrders, setPendingOrders] = useState(0);

  // Incoming-order count published by IncomingOrderAlert.
  useEffect(() => {
    const handler = (e: Event) => setPendingOrders((e as CustomEvent).detail as number);
    window.addEventListener('seecen-pending-orders', handler);
    return () => window.removeEventListener('seecen-pending-orders', handler);
  }, []);

  useEffect(() => { setMoreOpen(false); }, [location.pathname]);

  const title = pageTitle(location.pathname);
  const path = location.pathname.replace(/\/$/, '');
  const showNewOrder = can(role, '/demo/orders/new') && !['/demo/orders/new', '/demo/orders'].includes(path);

  return (
    <header className="workspace-header sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/85 px-3 backdrop-blur-md md:px-8 xl:px-10">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {isMobile && <BrandMark className="h-7 w-7 min-w-7 rounded-md" />}
        <button
          type="button"
          onClick={() => setStoreStatusOpen(true)}
          aria-label="Open store status"
          className="-ml-1.5 flex h-9 min-w-0 items-center gap-2 rounded-md px-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span aria-hidden="true" className={isOnline ? 'h-1.5 w-1.5 shrink-0 rounded-full bg-success' : 'h-1.5 w-1.5 shrink-0 rounded-full bg-subtle'} />
          <span className="truncate">{currentStore?.name || brand.name}</span>
          <span className="sr-only">{isOnline ? t('Online') : t('Offline')}</span>
        </button>
        {title && !isMobile && (
          <>
            <span aria-hidden="true" className="text-border-strong">/</span>
            <span className="truncate text-sm font-medium text-foreground">{t(title)}</span>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {isMobile && (
          <button type="button" onClick={openCommandBar} aria-label="Search" className={iconButton}>
            <Search className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </button>
        )}
        {!isMobile && <HelpSheet />}
        <DemoModeControl compact={isMobile} />
        <NotificationsDropdown />
        {showNewOrder && !isMobile && (
          <Button asChild size="sm" className="ml-2 h-8 gap-1.5 px-3 text-[13px]">
            <Link to="/demo/orders/new" onMouseEnter={() => preloadPage('/demo/orders/new')}>
              <Plus className="h-3.5 w-3.5" strokeWidth={2} />{t('New order')}
              {pendingOrders > 0 && <span className="num ml-0.5 rounded bg-primary-foreground/20 px-1 text-[11px]">{pendingOrders}</span>}
            </Link>
          </Button>
        )}
        {isMobile && (
          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button type="button" aria-label="Open navigation" className={iconButton}>
                <Menu className="h-[18px] w-[18px]" strokeWidth={1.6} />
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] p-0">
              <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
              <SheetDescription className="sr-only">Switch stores or open a workspace page.</SheetDescription>
              <SellerOSMoreMenu onClose={() => setMoreOpen(false)} />
            </SheetContent>
          </Sheet>
        )}
      </div>

      <StoreStatusDrawer
        open={storeStatusOpen}
        onOpenChange={setStoreStatusOpen}
        isOnline={isOnline}
        onToggleOnline={() => setIsOnline(!isOnline)}
      />
    </header>
  );
}
