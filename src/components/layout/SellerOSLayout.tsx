import { ReactNode, createContext, useContext } from 'react';
import { SellerOSSidebar, SIDEBAR_NARROW, SIDEBAR_WIDE } from './SellerOSSidebar';
import { SellerOSHeader } from './SellerOSHeader';
import { SellerOSBottomNav } from './SellerOSBottomNav';
import { WarningBannerSystem } from './WarningBannerSystem';
import { CommandPalette } from './CommandPalette';
import { PageTransition } from './PageTransition';
import { IncomingOrderAlert } from '@/components/orders/IncomingOrderAlert';
import { KeyboardShortcutsDialog } from './KeyboardShortcutsDialog';
import { SidebarProvider, useSidebar } from '@/contexts/SidebarContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/lib/utils';

// True once the persistent shell is on screen. Pages still wrap themselves in
// <SellerOSLayout>; inside the shell that wrapper renders only its children,
// so the sidebar and header are built once and never remount on navigation.
const InsideShell = createContext(false);

function Frame({ children }: { children: ReactNode }) {
  const { collapsed } = useSidebar();
  const isMobile = useIsMobile();
  return (
    <div className="workspace min-h-dvh bg-background">
      <a href="#workspace-main" className="sr-only fixed left-4 top-3 z-[100] rounded-md bg-foreground px-4 py-3 text-sm text-background focus:not-sr-only">Skip to content</a>
      {!isMobile && <SellerOSSidebar />}

      <div
        className="flex min-h-dvh min-w-0 flex-col transition-[margin] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
        style={{ marginLeft: isMobile ? 0 : (collapsed ? SIDEBAR_NARROW : SIDEBAR_WIDE) + 12 }}
      >
        <SellerOSHeader />
        <WarningBannerSystem />
        <main id="workspace-main" tabIndex={-1} className={cn(
          'workspace-main min-w-0 flex-1 outline-none',
          isMobile ? 'px-4 pb-[calc(104px+env(safe-area-inset-bottom))] pt-2' : 'px-8 pb-12 pt-2 xl:px-10',
        )}>
          <div className="workspace-content"><PageTransition>{children}</PageTransition></div>
        </main>
      </div>

      {isMobile && <SellerOSBottomNav />}
      <IncomingOrderAlert />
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
