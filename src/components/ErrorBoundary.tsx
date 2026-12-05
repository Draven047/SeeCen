import { Component, type ReactNode } from 'react';
import { isDemoMode, resetDemoData } from '@/integrations/supabase/client';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Unhandled application error', error);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-muted px-5">
        <div className="w-full max-w-md rounded-[28px] border border-border bg-card p-8 text-center shadow-[0_18px_60px_-45px_rgba(15,23,42,0.45)]">
          <p className="text-4xl">😵</p>
          <h1 className="mt-4 text-xl font-bold text-foreground">Something went wrong</h1>
          <p className="mt-2 text-sm font-medium leading-6 text-muted-foreground">
            The app hit an unexpected error. Reloading usually fixes it
            {isDemoMode ? '; if it keeps happening, reset the demo data.' : '.'}
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-foreground px-5 text-sm font-bold text-background transition-colors hover:bg-foreground/90"
            >
              Reload the app
            </button>
            {isDemoMode && (
              <button
                type="button"
                onClick={() => resetDemoData()}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-muted px-5 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground"
              >
                Reset demo data and reload
              </button>
            )}
          </div>
          <p className="mt-5 break-words text-left font-mono text-[11px] leading-5 text-subtle">
            {String(this.state.error.message || this.state.error)}
          </p>
        </div>
      </div>
    );
  }
}
