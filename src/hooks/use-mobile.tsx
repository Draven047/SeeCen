import * as React from "react";

const MOBILE_BREAKPOINT = 768;

function matches(breakpoint: number) {
  return typeof window !== "undefined" && window.innerWidth < breakpoint;
}

export function useIsMobile(breakpoint = MOBILE_BREAKPOINT) {
  // Read the width on the very first render so a phone never paints the
  // desktop layout for a frame.
  const [isMobile, setIsMobile] = React.useState(() => matches(breakpoint));

  React.useEffect(() => {
    const mql = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
    const onChange = () => setIsMobile(matches(breakpoint));
    mql.addEventListener("change", onChange);
    onChange();
    return () => mql.removeEventListener("change", onChange);
  }, [breakpoint]);

  return isMobile;
}
