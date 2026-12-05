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
import { IconMenu, IconPlus, IconSearch } from '@/components/icons';
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { Button } from '@/components/ui/button';
import { SellerOSMoreMenu } from './SellerOSMoreMenu';
import { StoreStatusDrawer } from './StoreStatusDrawer';
import { can, pageTitle } from '@/config/navigation';
import { openCommandBar } from '@/lib/commandBar';
import { preloadPage } from '@/routes/pages';

/** Round, raised icon buttons used across the header. */
export const iconButton = 'relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-card text-foreground shadow-card transition-[background-color,transform] hover:bg-raised hover:-translate-y-px active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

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
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
    <header className={`workspace-header sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-3 px-4 backdrop-blur-xl transition-[background-color,box-shadow] duration-300 md:px-8 xl:px-10 ${scrolled ? 'bg-background/80 shadow-[0_1px_0_hsl(var(--border)),0_10px_30px_-24px_hsl(240_10%_10%/0.35)]' : 'bg-background/0'}`}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {isMobile && <BrandMark className="h-8 w-8 min-w-8 rounded-[10px]" />}
        <div className="min-w-0">
          {!isMobile && title && <p className="truncate text-[17px] font-semibold tracking-[-0.02em] text-foreground">{t(title)}</p>}
          <button type="button" onClick={() => setStoreStatusOpen(true)} aria-label="Open store status"
            className="-mx-1 flex min-w-0 items-center gap-1.5 rounded-md px-1 text-[13px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span aria-hidden="true" className="relative flex h-2 w-2">
              {isOnline && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-40 motion-reduce:hidden" />}
              <span className={isOnline ? 'relative h-2 w-2 rounded-full bg-success' : 'relative h-2 w-2 rounded-full bg-subtle'} />
            </span>
            <span className={isMobile ? 'truncate text-[15px] font-semibold text-foreground' : 'truncate'}>{currentStore?.name || brand.name}</span>
            <span className="sr-only">{isOnline ? t('Online') : t('Offline')}</span>
          </button>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isMobile && (
          <button type="button" onClick={openCommandBar} aria-label="Search" className={iconButton}>
            <IconSearch className="h-[18px] w-[18px]" />
          </button>
        )}
        {!isMobile && <HelpSheet />}
        {!isMobile && <DemoModeControl />}
        <NotificationsDropdown />
        {showNewOrder && !isMobile && (
          <Button asChild className="ml-1 gap-1.5">
            <Link to="/demo/orders/new" onMouseEnter={() => preloadPage('/demo/orders/new')}>
              <IconPlus className="h-4 w-4" weight="bold" />{t('New order')}
              {pendingOrders > 0 && <span className="num ml-0.5 rounded-full bg-white/20 px-1.5 text-[11px]">{pendingOrders}</span>}
            </Link>
          </Button>
        )}
        {isMobile && (
          <Drawer open={moreOpen} onOpenChange={setMoreOpen} shouldScaleBackground={false}>
            <DrawerTrigger asChild>
              <button type="button" aria-label="Open navigation" className={iconButton}>
                <IconMenu className="h-[18px] w-[18px]" />
              </button>
            </DrawerTrigger>
            <DrawerContent>
              <DrawerTitle className="sr-only">Workspace navigation</DrawerTitle>
              <DrawerDescription className="sr-only">Switch stores or open a workspace page.</DrawerDescription>
              <SellerOSMoreMenu onClose={() => setMoreOpen(false)} />
            </DrawerContent>
          </Drawer>
        )}
      </div>

      <StoreStatusDrawer open={storeStatusOpen} onOpenChange={setStoreStatusOpen} isOnline={isOnline} onToggleOnline={() => setIsOnline(!isOnline)} />
    </header>
  );
}
