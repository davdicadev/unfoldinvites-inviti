import it from './it.json';

export type Lang = 'it';
export type Dict = typeof it;

const dicts: Record<Lang, Dict> = { it };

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
