// Contesto condiviso dalle sezioni: contenuti, traduzioni, formati.

import { createFormat } from './format.js';

export function createContext(content, strings) {
  const locale = content.meta?.lang || 'it';
  const fmt = createFormat(locale, content.meta?.timeZone || 'Europe/Rome');

  /** t('chiave', {var}) — con count usa le forme .one / .other */
  function t(key, vars = {}) {
    let template = strings[key];
    if (template == null && 'count' in vars) {
      const rule = new Intl.PluralRules(locale).select(vars.count);
      template = strings[`${key}.${rule}`] ?? strings[`${key}.other`];
    }
    if (template == null) {
      console.warn(`[i18n] chiave mancante: ${key}`);
      return key;
    }
    return template.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
  }

  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  return { content, strings, locale, fmt, t, reducedMotion };
}
