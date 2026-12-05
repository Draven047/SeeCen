// The command bar lives once in the shell; anything can ask it to open.
const EVENT = 'seecen:command-bar';

export function openCommandBar() {
  window.dispatchEvent(new Event(EVENT));
}

export function onCommandBarOpen(handler: () => void) {
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}

export const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const commandKey = isMac ? '⌘' : 'Ctrl';
