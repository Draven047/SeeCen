import { useStore } from '@/contexts/StoreContext';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Store } from 'lucide-react';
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
        <Store className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.6} />
        {!collapsed && <span className="truncate text-sm font-bold">{currentStore.name}</span>}
      </div>
    );
  }

  if (collapsed) {
    return (
      <div className="flex h-8 items-center justify-center rounded-md border border-sidebar-border bg-background" title={currentStore?.name}>
        <Store className="h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <Select value={currentStore?.id || ''} onValueChange={setCurrentStoreId}>
      <SelectTrigger aria-label="Select store" className="h-8 rounded-md border-sidebar-border bg-background px-2.5 text-[13px] font-medium text-foreground shadow-none hover:border-border-strong md:h-8 max-md:h-11">
        <div className="flex items-center gap-2">
          <Store className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={1.6} />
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
