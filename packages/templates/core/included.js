// Save the Date e Save the Date 3D Pop-Up inclusi nell'invito Complete (decisione del 28/12/2026).
// Si creano dai dati dell'invito: nomi, data e ora, luogo e città, lingue. Il resto (testi,
// musica, busta) viene dalla demo del template, come per una bozza nuova.

import { createDraft, mainDay, syncDerived } from './draft.js';

/** I prodotti inclusi, nell'ordine in cui si mostrano. */
export const INCLUDED_PRODUCTS = ['save_the_date', 'save_the_date_popup'];

const SUFFIX = { save_the_date: 'std', save_the_date_popup: 'popup' };

/**
 * Il template di un prodotto incluso, nella stessa collezione dell'invito
 * (convenzione degli id: "madreperla" → "madreperla-std", "madreperla-popup").
 * null se la collezione non ce l'ha ancora (per esempio Santorini).
 */
export function includedTemplate(templates, invitationTemplate, product) {
  const t = templates[`${invitationTemplate.id}-${SUFFIX[product]}`];
  return t && t.product === product ? t : null;
}

function fit(schema, key, text) {
  const max = schema?.properties?.event?.properties?.[key]?.maxLength;
  return typeof text === 'string' && max ? text.slice(0, max).trim() : text;
}

/** Contenuti di partenza del Save the Date (o del Pop-Up) a partire dall'invito. */
export function includedDraft(template, invitation) {
  const day = mainDay(invitation);
  let c = createDraft(template, {
    partner1: invitation.couple?.partner1 ?? '',
    partner2: invitation.couple?.partner2 ?? '',
    mainDate: day.date,
    dayCount: 1,
    languages: invitation.languages,
  });
  const ev = invitation.event ?? {};
  const next = { ...c.event };
  if (typeof ev.start === 'string' && ev.start) next.start = ev.start;
  if (typeof ev.place === 'string' && ev.place.trim()) next.place = fit(template.schema, 'place', ev.place);
  if (typeof ev.city === 'string' && ev.city.trim()) next.city = fit(template.schema, 'city', ev.city);
  c = { ...c, event: next };
  if (invitation.meta?.timeZone) c.meta = { ...c.meta, timeZone: invitation.meta.timeZone };
  return syncDerived(c);
}
