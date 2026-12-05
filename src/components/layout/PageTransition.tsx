import { ReactNode } from 'react';

// Pages appear in place. The shell stays mounted between routes, so there is
// nothing to fade in and no reason to hide content that is already there.
export function PageTransition({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
