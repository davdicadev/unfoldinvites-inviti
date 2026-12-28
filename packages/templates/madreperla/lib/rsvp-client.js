// Invio dell'RSVP al Worker (content.rsvp.endpoint, impostato alla pubblicazione).
// In anteprima l'endpoint non c'è: la risposta viene simulata e non lascia il telefono.
// Dopo l'invio, l'id e il codice per modificarla restano su questo telefono.

const memory = [];

export class RsvpError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/**
 * @typedef {{name:string, days:Record<string,boolean>, companions:number, children:number, vegetarians:number, allergies:string, allergiesConsent:boolean, notes:string, lang:string}} RsvpPayload
 * @param {RsvpPayload} payload
 * @param {{endpoint?:string|null, edit?:{id:string, token:string}|null}} options
 */
export async function submitRsvp(payload, { endpoint = null, edit = null } = {}) {
  if (!endpoint) {
    await new Promise((r) => setTimeout(r, 650));
    memory.push({ ...payload, at: new Date().toISOString() });
    return { ok: true, simulated: true, id: edit?.id ?? null, token: edit?.token ?? null };
  }
  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(edit ? { ...payload, editId: edit.id, editToken: edit.token } : payload),
    });
  } catch {
    throw new RsvpError('network');
  }
  const body = await res.json().catch(() => ({}));
  // La risposta di prima non c'è più (cancellata): si rimanda come nuova.
  if (edit && body.error === 'edit') return submitRsvp(payload, { endpoint });
  if (!res.ok) throw new RsvpError(body.error || 'network');
  return { ok: true, id: body.id, token: body.token ?? edit?.token ?? null };
}

/** Errori del modulo: nome, una risposta per ogni giorno. */
export function validateRsvp(data, dayIds) {
  const errors = {};
  if (!data.name || data.name.trim().length < 2) errors.name = 'rsvp.errorName';
  if (dayIds.some((id) => typeof data.days[id] !== 'boolean')) errors.attending = 'rsvp.errorAttending';
  if (data.allergies && !data.allergiesConsent) errors.consent = 'rsvp.errorConsent';
  return errors;
}

const key = (endpoint) => `unfold-rsvp:${endpoint}`;

/** La risposta già data da questo telefono (per mostrarla e poterla modificare). */
export function loadSaved(endpoint) {
  if (!endpoint) return null;
  try {
    return JSON.parse(localStorage.getItem(key(endpoint)) || 'null');
  } catch {
    return null;
  }
}

export function saveLocal(endpoint, value) {
  if (!endpoint) return;
  try {
    localStorage.setItem(key(endpoint), JSON.stringify(value));
  } catch {
    /* memoria del browser non disponibile: la risposta è comunque salvata */
  }
}
