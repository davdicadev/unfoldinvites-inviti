import "server-only";

// Iscrizione alla stessa lista Brevo della landing (landing/worker). BREVO_LIST_ID esiste solo in
// produzione: in staging e in locale l'iscrizione resta nel database, senza toccare la lista vera.

type Signup = { email: string; name: string; month: number | null; year: number | null; locale: string; code: string };

export async function addToBrevoList(s: Signup): Promise<void> {
  const key = process.env.BREVO_API_KEY;
  const listId = Number(process.env.BREVO_LIST_ID);
  if (!key || !listId) return;
  const headers = { "api-key": key, accept: "application/json", "content-type": "application/json" };
  const signal = AbortSignal.timeout(10_000);
  const known = await fetch(`https://api.brevo.com/v3/contacts/${encodeURIComponent(s.email)}`, { headers, signal });
  if (!known.ok && known.status !== 404) throw new Error(`brevo_get_${known.status}`);
  // Chi è già in lista tiene i suoi dati e il suo codice amico.
  if (known.ok && ((await known.json()) as { listIds?: number[] }).listIds?.includes(listId)) return;
  const attributes: Record<string, string | number> = { NOME: s.name, LINGUA: s.locale, REF_CODE: s.code, DATA_ISCRIZIONE: new Date().toISOString().slice(0, 10) };
  if (s.month) attributes.MESE_MATRIMONIO = s.month;
  if (s.year) attributes.ANNO_MATRIMONIO = s.year;
  const res = await fetch("https://api.brevo.com/v3/contacts", {
    method: "POST",
    headers,
    signal,
    body: JSON.stringify({ email: s.email, attributes, listIds: [listId], updateEnabled: true }),
  });
  if (!res.ok) throw new Error(`brevo_add_${res.status}`);
}
