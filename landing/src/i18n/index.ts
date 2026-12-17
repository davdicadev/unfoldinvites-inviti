import it from './it.json';
import en from './en.json';

export type Lang = 'it' | 'en';
export type Dict = typeof it;
export const langs: Lang[] = ['it', 'en'];

const dicts: Record<Lang, Dict> = { it, en };

export function getDict(lang: Lang = 'it'): Dict {
  return dicts[lang];
}

/** Sostituisce i segnaposto {chiave} in un testo. */
export function fmt(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}

/** Percorso interno con il prefisso del sito (base). */
export function url(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.replace(/^\//, '');
  return `${base}/${clean}`;
}

/** Le pagine del sito e il loro indirizzo in ogni lingua (l'italiano senza prefisso). */
export type PageKey = 'home' | 'thanks' | 'terms' | 'privacy' | 'cookie';
const paths: Record<Lang, Record<PageKey, string>> = {
  it: { home: '', thanks: 'grazie/', terms: 'termini/', privacy: 'privacy/', cookie: 'cookie/' },
  en: { home: 'en/', thanks: 'en/thanks/', terms: 'en/terms/', privacy: 'en/privacy/', cookie: 'en/cookies/' },
};

/** Indirizzo interno di una pagina nella lingua indicata. */
export function pageUrl(lang: Lang, key: PageKey): string {
  return url(paths[lang][key]);
}

/** Percorso di una pagina senza il prefisso del sito (per gli indirizzi assoluti). */
export function pagePath(lang: Lang, key: PageKey): string {
  return paths[lang][key];
}
