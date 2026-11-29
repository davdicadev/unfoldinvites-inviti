// Template HTML sicuri: ogni valore interpolato viene sottoposto a escape,
// tranne il markup già prodotto da html`` o marcato con raw().
// I contenuti arriveranno dagli sposi tramite il wizard: non vanno mai
// inseriti nella pagina senza escape.

const RAW = Symbol('raw');

export function raw(markup) {
  return { [RAW]: true, value: String(markup ?? '') };
}

export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toMarkup(value) {
  if (value == null || value === false || value === true) return '';
  if (Array.isArray(value)) return value.map(toMarkup).join('');
  if (typeof value === 'object' && value[RAW]) return value.value;
  return esc(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  for (let i = 0; i < values.length; i += 1) {
    out += toMarkup(values[i]) + strings[i + 1];
  }
  return raw(out);
}

export function toString(markup) {
  return toMarkup(markup);
}

/** Testo con a capo: ogni riga diventa una <br>. */
export function lines(text) {
  return raw(String(text ?? '').split('\n').map(esc).join('<br>'));
}
