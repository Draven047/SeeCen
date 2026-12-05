import { Storefront } from '@phosphor-icons/react';
import { useStore } from '@/contexts/StoreContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

export function StoreSwitcher({ collapsed }: { collapsed?: boolean }) {
  const { stores, currentStore, setCurrentStoreId } = useStore();

  if (stores.length <= 1) {
    if (!currentStore) return null;
    return (
      <div className={cn(
        "flex min-h-[44px] items-center gap-2 rounded-lg bg-muted px-3 py-2 text-foreground",
        collapsed && "justify-center px-0"
      )}>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted"><Storefront className="h-4 w-4 text-foreground" weight="duotone" /></span>
        {!collapsed && <span className="truncate text-sm font-bold">{currentStore.name}</span>}
      </div>
    );
  }

  if (collapsed) {
    return (
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-muted" title={currentStore?.name}>
        <Storefront className="h-5 w-5 text-foreground" />
      </div>
    );
  }

  return (
    <Select value={currentStore?.id || ''} onValueChange={setCurrentStoreId}>
      <SelectTrigger aria-label="Select store" className="h-11 rounded-xl border-sidebar-border bg-card px-3 text-[13.5px] font-medium text-foreground shadow-none hover:bg-raised">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-muted"><Storefront className="h-4 w-4 text-foreground" weight="duotone" /></span>
          <SelectValue placeholder="Select store" />
        </div>
      </SelectTrigger>
      <SelectContent>
        {stores.map(store => (
          <SelectItem key={store.id} value={store.id}>
            {store.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
