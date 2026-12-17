import { useSyncExternalStore } from 'react';

function subscribe() {
  return () => {};
}

function getSnapshot() {
  return true;
}

function getServerSnapshot() {
  return false;
}

/**
 * True on the client after hydration; false while server rendering and during
 * the first hydration pass. Used to mount localStorage-dependent UI (theme
 * labels, disclaimer) without diverging from the prerendered markup.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
