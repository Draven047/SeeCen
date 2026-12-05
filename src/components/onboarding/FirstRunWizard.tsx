import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Download, Languages, Rocket, Store } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { isDemoMode, setupMyStore, SETUP_MARKER_KEY } from '@/integrations/supabase/client';
import { usePwaInstall } from '@/hooks/usePwaInstall';
import { useTranslation } from 'react-i18next';
import { setLanguage } from '@/i18n';
import { brand } from '@/config/brand';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'bn', label: 'বাংলা' },
  { code: 'mr', label: 'मराठी' },
];

function markerExists(): boolean {
  try { return localStorage.getItem(SETUP_MARKER_KEY) != null; } catch { return true; }
}

export const SETUP_REQUEST_KEY = 'seecen-setup-requested';
function setupRequested(): boolean {
  try { return sessionStorage.getItem(SETUP_REQUEST_KEY) === '1'; } catch { return false; }
}

function writeMarker(mode: 'sample' | 'my-store', lang: string) {
  try {
    localStorage.setItem(SETUP_MARKER_KEY, JSON.stringify({ mode, lang, completedAt: new Date().toISOString() }));
    localStorage.setItem('seecen-lang', lang);
  } catch { /* storage unavailable */ }
}

export function FirstRunWizard() {
  const { t } = useTranslation();
  const [dismissed, setDismissed] = useState(markerExists);
  const [step, setStep] = useState<'language' | 'mode' | 'store' | 'done'>('language');
  const [lang, setLang] = useState('en');
  const [storeName, setStoreName] = useState('');
  const [city, setCity] = useState('');
  const [chosenMode, setChosenMode] = useState<'sample' | 'my-store'>('sample');
  const { canInstall, install, isIos, isStandalone } = usePwaInstall();

  // In a browser, visitors land straight in the sample store; choosing a
  // language or setting up their own store is one click away in the header.
  // The installed app is somebody's own copy, so it still starts with setup.
  const installed = isStandalone || (typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window);
  const wanted = installed || setupRequested();
  useEffect(() => {
    if (isDemoMode && !dismissed && !wanted) {
      try { localStorage.setItem(SETUP_MARKER_KEY, JSON.stringify({ mode: 'sample', completedAt: new Date().toISOString() })); } catch { /* storage unavailable */ }
      setDismissed(true);
    }
  }, [dismissed, wanted]);

  if (!isDemoMode || dismissed || !wanted) return null;

  const finishSample = () => {
    setChosenMode('sample');
    writeMarker('sample', lang);
    setStep('done');
  };

  const finishMyStore = () => {
    setChosenMode('my-store');
    writeMarker('my-store', lang);
    setupMyStore(storeName, city);
    setStep('done');
  };

  const close = () => {
    try { sessionStorage.removeItem(SETUP_REQUEST_KEY); } catch { /* storage unavailable */ }
    setDismissed(true);
    if (chosenMode === 'my-store') window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-[#080a0e]/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-[28px] bg-card p-6 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.8)] sm:p-8">
        {/* Brand mark */}
        <div className="mb-6 flex items-center gap-3">
          <BrandMark className="h-11 w-11" />
          <div>
            <p className="text-base font-bold text-foreground">{brand.name}</p>
            <p className="text-xs font-medium text-subtle">{t('Your store, on your computer')}</p>
          </div>
        </div>

        {step === 'language' && (
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-foreground">
              <Languages className="h-4 w-4 text-primary" />
              Choose your language / अपनी भाषा चुनें
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => { setLang(l.code); setLanguage(l.code); }}
                  className={cn(
                    'min-h-[48px] rounded-2xl border px-4 text-sm font-bold transition-colors',
                    lang === l.code
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-foreground hover:bg-muted',
                  )}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] font-medium leading-4 text-subtle">
              Interface translations are rolling out — your choice is saved and applies as they land.
            </p>
            <button
              type="button"
              onClick={() => setStep('mode')}
              className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-foreground text-sm font-bold text-background transition-colors hover:bg-foreground/90"
            >
              {t('Continue')} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 'mode' && (
          <div>
            <p className="text-sm font-bold text-foreground">{t('How do you want to start?')}</p>
            <button
              type="button"
              onClick={() => setStep('store')}
              className="mt-4 flex w-full items-start gap-3 rounded-2xl border-2 border-primary bg-primary/5 p-4 text-left transition-transform hover:scale-[1.01]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
                <Store className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-foreground">{t('Set up my store')}</span>
                <span className="mt-0.5 block text-xs font-medium leading-5 text-muted-foreground">
                  {t('Start fresh with your own store name. Add your products and orders — everything stays on this computer.')}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={finishSample}
              className="mt-2 flex w-full items-start gap-3 rounded-2xl border border-border p-4 text-left transition-colors hover:bg-muted"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-primary">
                <Rocket className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-foreground">{t('Explore with sample data')}</span>
                <span className="mt-0.5 block text-xs font-medium leading-5 text-muted-foreground">
                  {t('Look around a busy example store first. You can switch to your own store anytime from the Demo menu.')}
                </span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setStep('language')}
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-subtle hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" /> {t('Back')}
            </button>
          </div>
        )}

        {step === 'store' && (
          <div>
            <p className="text-sm font-bold text-foreground">{t('Tell us about your store')}</p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-xs font-bold text-muted-foreground">{t('Store name')}</label>
                <Input
                  autoFocus
                  placeholder="e.g. Sharma Fashion House"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="mt-1 min-h-[48px] rounded-xl"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-muted-foreground">{t('City')}</label>
                <Input
                  placeholder="e.g. Jaipur"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 min-h-[48px] rounded-xl"
                />
              </div>
            </div>
            <button
              type="button"
              disabled={storeName.trim().length < 2}
              onClick={finishMyStore}
              className="mt-5 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-bold text-white transition-colors hover:bg-primary/90 disabled:opacity-40"
            >
              {t('Create my store')} <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setStep('mode')}
              className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-subtle hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" /> {t('Back')}
            </button>
          </div>
        )}

        {step === 'done' && (
          <div className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#22a06b]/10 text-[#22a06b]">
              <Check className="h-7 w-7" />
            </span>
            <p className="mt-4 text-lg font-bold text-foreground">
              {chosenMode === 'my-store' ? `${storeName.trim()} ✓` : t("You're all set!")}
            </p>
            <p className="mx-auto mt-1 max-w-xs text-xs font-medium leading-5 text-muted-foreground">
              {chosenMode === 'my-store'
                ? 'Add your first product from Catalogue, then create your first order. Your data stays on this computer — take backups from the Demo menu.'
                : 'Explore freely — nothing you do here affects anyone. Reset anytime from the Demo menu.'}
            </p>
            {canInstall && !isStandalone && (
              <button
                type="button"
                onClick={() => install()}
                className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-primary/30 bg-primary/5 text-sm font-bold text-primary transition-colors hover:bg-primary/10"
              >
                <Download className="h-4 w-4" /> {t('Install SeeCen as an app')}
              </button>
            )}
            {isIos && !isStandalone && (
              <p className="mt-3 text-[11px] font-medium text-subtle">
                On iPhone/iPad: tap Share, then “Add to Home Screen” to install.
              </p>
            )}
            <button
              type="button"
              onClick={close}
              className="mt-4 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-foreground text-sm font-bold text-background transition-colors hover:bg-foreground/90"
            >
              {t('Open my dashboard')} <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
