import { Flask } from '@phosphor-icons/react';
import { useRef, useState } from 'react';
import { Download, MonitorDown, RotateCcw, ShoppingBag, Store, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_OPTIONS, setLanguage } from '@/i18n';
import { importDemoData, isDemoMode, resetDemoData, SETUP_MARKER_KEY } from '@/integrations/supabase/client';
import { downloadBackup } from '@/lib/backup';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { brand } from '@/config/brand';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export function DemoModeControl({ compact = false }: { compact?: boolean }) {
  const { t, i18n } = useTranslation();
  const [confirming, setConfirming] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { canInstall, install, isStandalone } = usePwaInstall();

  if (!isDemoMode) return null;

  const reopenWizard = () => {
    try {
      localStorage.removeItem(SETUP_MARKER_KEY);
      sessionStorage.setItem('seecen-setup-requested', '1');
    } catch { /* noop */ }
    window.location.reload();
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const result = importDemoData(text);
    if (result.ok) {
      toast.success('Backup restored — reloading');
      setTimeout(() => window.location.reload(), 600);
    } else {
      toast.error(result.error || 'Import failed');
    }
  };

  return (
    <Popover onOpenChange={() => setConfirming(false)}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="About demo mode"
          title="About demo mode"
          className={`inline-flex h-10 items-center gap-1.5 rounded-full bg-card text-[13px] font-medium text-foreground shadow-card transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${compact ? 'w-10 justify-center' : 'px-3.5'}`}
        >
          <Flask className="h-[18px] w-[18px]" weight="duotone" />
          {!compact && 'Sample store'}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 rounded-xl p-4">
        <p className="text-sm font-bold text-foreground">{t('Demo sandbox')}</p>
        <p className="mt-2 text-xs font-medium leading-5 text-muted-foreground">
          You are browsing {brand.name}&apos;s built-in demo. Data is seeded in your
          browser and saved locally, so your changes survive refreshes. Connect
          your own Supabase project to run it for real — see SELF_HOSTING.md in
          the repository.
        </p>

        <div className="mt-3">
          <p className="text-[10px] font-black uppercase tracking-normal text-subtle">{t('Language')}</p>
          <div className="mt-1.5 grid grid-cols-3 gap-1">
            {LANGUAGE_OPTIONS.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={
                  i18n.language === lang.code
                    ? 'min-h-[32px] rounded-md bg-primary px-2 text-[11px] font-bold text-white'
                    : 'min-h-[32px] rounded-md bg-muted px-2 text-[11px] font-bold text-muted-foreground hover:text-foreground'
                }
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>

        {canInstall && !isStandalone && (
          <button
            type="button"
            onClick={() => install()}
            className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md border border-primary/30 bg-primary/5 px-4 text-xs font-bold text-primary transition-colors hover:bg-primary/10"
          >
            <MonitorDown className="h-3.5 w-3.5" />
            {t('Install SeeCen as an app')}
          </button>
        )}

        <button
          type="button"
          onClick={reopenWizard}
          className="mt-2 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md bg-muted px-4 text-xs font-bold text-foreground transition-colors hover:text-foreground"
        >
          <Store className="h-3.5 w-3.5" />
          {t('Set up my own store')}
        </button>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('seecen-simulate-order'))}
          className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-xs font-bold text-white transition-colors hover:bg-primary/90"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          {t('Simulate incoming order')}
        </button>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => downloadBackup()}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md bg-muted px-3 text-xs font-bold text-foreground transition-colors hover:text-foreground"
          >
            <Download className="h-3.5 w-3.5" />
            {t('Export backup')}
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-md bg-muted px-3 text-xs font-bold text-foreground transition-colors hover:text-foreground"
          >
            <Upload className="h-3.5 w-3.5" />
            {t('Import backup')}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => {
              handleImportFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            if (!confirming) { setConfirming(true); return; }
            resetDemoData();
          }}
          className={
            confirming
              ? 'mt-2 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md bg-[#c2352b] px-4 text-xs font-bold text-white transition-colors'
              : 'mt-2 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-md bg-foreground px-4 text-xs font-bold text-background transition-colors hover:bg-foreground/90'
          }
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {confirming ? t('Click again to wipe and re-seed') : t('Reset demo data')}
        </button>
      </PopoverContent>
    </Popover>
  );
}
