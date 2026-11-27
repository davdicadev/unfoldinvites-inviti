// Invio dell'RSVP.
// Prototipo: nessun dato lascia il telefono, la risposta resta solo nella
// memoria della pagina. Quando content.rsvp.endpoint sarà valorizzato
// (Worker Cloudflare + D1), lo stesso modulo invierà la risposta lì
// senza cambiare il form.

const memory = [];

/**
 * @typedef {{name:string, attending:boolean, companions:number, allergies:string, notes:string}} RsvpPayload
 * @param {RsvpPayload} payload
 * @param {{endpoint?:string|null, invitationId?:string}} options
 */
export async function submitRsvp(payload, { endpoint = null, invitationId = 'demo' } = {}) {
  if (!endpoint) {
    await new Promise((r) => setTimeout(r, 650));
    memory.push({ ...payload, at: new Date().toISOString() });
    return { ok: true, simulated: true };
  }
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ invitationId, ...payload }),
  });
  if (!res.ok) throw new Error(`RSVP ${res.status}`);
  return res.json();
}

export function validateRsvp(data) {
  const errors = {};
  if (!data.name || data.name.trim().length < 2) errors.name = 'rsvp.errorName';
  if (data.attending !== true && data.attending !== false) errors.attending = 'rsvp.errorAttending';
  return errors;
}
