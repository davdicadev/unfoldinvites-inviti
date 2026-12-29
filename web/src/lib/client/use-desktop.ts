"use client";

import { useSyncExternalStore } from "react";

/**
 * Da qui in su le pagine usano la composizione da computer.
 * Stesso valore nelle @media dei moduli CSS (min-width: 960px): se cambia, va cambiato ovunque.
 */
const DESKTOP = "(min-width: 960px)";

const subscribe = (onChange: () => void) => {
  const mq = window.matchMedia(DESKTOP);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

/** Sul server e al primo disegno è false: si parte sempre dal telefono. */
export function useIsDesktop(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(DESKTOP).matches, () => false);
}
