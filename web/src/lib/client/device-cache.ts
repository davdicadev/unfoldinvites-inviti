/**
 * Promemoria sul dispositivo per i moduli non ancora salvati sul server (oggi solo "Si comincia").
 * Ogni voce porta l'id dell'account; a ogni accesso si cancella tutto, così chi entra dopo
 * sullo stesso browser non vede mai i dati di un altro account.
 */
const PREFIX = "unfold.";

export function cacheKey(name: string, userId: string) {
  return `${PREFIX}${name}.${userId}`;
}

/** Cancella tutte le voci di Unfold, oppure tutte tranne `keep`. */
export function clearDeviceCache(keep?: string) {
  try {
    for (const k of Object.keys(localStorage)) {
      if (k.startsWith(PREFIX) && k !== keep) localStorage.removeItem(k);
    }
  } catch {
    // Navigazione privata o archiviazione disattivata: non c'è niente da cancellare.
  }
}

export function readDeviceCache<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

export function writeDeviceCache(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Spazio pieno o navigazione privata: non è indispensabile.
  }
}
