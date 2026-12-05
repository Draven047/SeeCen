import { ReactNode, createContext, useContext } from 'react';
import { SellerOSSidebar } from './SellerOSSidebar';
import { SellerOSHeader } from './SellerOSHeader';
import { SellerOSBottomNav } from './SellerOSBottomNav';
import { WarningBannerSystem } from './WarningBannerSystem';
import { CommandPalette } from './CommandPalette';
import { IncomingOrderAlert } from '@/components/orders/IncomingOrderAlert';
import { KeyboardShortcutsDialog } from './KeyboardShortcutsDialog';
import { NewOrderFAB } from './NewOrderFAB';
import { SidebarProvider, useSidebar } from '@/contexts/SidebarContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';
import { useLocation } from 'react-router-dom';

// True once the persistent shell is on screen. Pages still wrap themselves in
// <SellerOSLayout>; inside the shell that wrapper renders only its children,
// so the sidebar and header are built once and never remount on navigation.
const InsideShell = createContext(false);

function Frame({ children }: { children: ReactNode }) {
  const { collapsed } = useSidebar();
  const isMobile = useIsMobile();
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, '');
  // The floating button would cover controls on the two order screens and
  // repeats the Hub's own "New order" button.
  const showFab = isMobile && !['/demo/orders', '/demo/orders/new'].includes(path);

  return (
    <div className="workspace min-h-dvh bg-background">
      <a href="#workspace-main" className="sr-only fixed left-4 top-3 z-[100] rounded-md bg-foreground px-4 py-3 text-sm text-background focus:not-sr-only">Skip to content</a>
      {!isMobile && <SellerOSSidebar />}

      <div className={cn(
        'flex min-h-dvh min-w-0 flex-col transition-[margin] duration-200 ease-out motion-reduce:transition-none',
        isMobile ? 'ml-0' : collapsed ? 'ml-[60px]' : 'ml-[232px]',
      )}>
        <SellerOSHeader />
        <WarningBannerSystem />
        <main id="workspace-main" tabIndex={-1} className={cn(
          'workspace-main min-w-0 flex-1 outline-none',
          isMobile ? 'px-4 pb-[calc(84px+env(safe-area-inset-bottom))] pt-5' : 'px-8 pb-12 pt-7 xl:px-10',
        )}>
          <div className="workspace-content">{children}</div>
        </main>
      </div>

      {isMobile && <SellerOSBottomNav />}
      <IncomingOrderAlert />
      {showFab && <NewOrderFAB />}
      <CommandPalette />
      <KeyboardShortcutsDialog />
    </div>
  );
}

/** The persistent workspace frame. Mounted once, around the routed page. */
export function WorkspaceShell({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <InsideShell.Provider value={true}>
        <Frame>{children}</Frame>
      </InsideShell.Provider>
    </SidebarProvider>
  );
}

export function SellerOSLayout({ children }: { children: ReactNode }) {
  const inside = useContext(InsideShell);
  if (inside) return <>{children}</>;
  return <WorkspaceShell>{children}</WorkspaceShell>;
}
