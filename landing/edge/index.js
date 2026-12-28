/**
 * Lingua alla prima visita, solo sulla home italiana "/" (wrangler.jsonc: run_worker_first).
 * Browser in italiano → resta qui; in un'altra lingua → /en/. Tutto il resto è statico.
 *
 * Non si sposta mai:
 * - chi ha già scelto l'italiano (cookie NEXT_LOCALE, lo stesso della piattaforma) o arriva con ?lang=;
 * - chi si muove dentro il sito (così il selettore IT funziona anche con i cookie bloccati);
 * - motori di ricerca e anteprime dei link (WhatsApp, Facebook…), e chi non indica una lingua.
 */
const COOKIE = 'NEXT_LOCALE';
const BOTS = /googlebot|google-inspectiontool|googleother|bingbot|[a-z]+bot[/;) ]|crawler|spider|slurp|facebookexternalhit|facebookcatalog|^whatsapp\//i;

/** Stessa regola della piattaforma (web/src/i18n/config.ts): vale la lingua con priorità più alta. */
export function browserLang(header) {
  let best = null;
  for (const part of (header ?? '').split(',').slice(0, 20)) {
    const [rawTag, ...params] = part.trim().split(';');
    const tag = rawTag.trim().toLowerCase();
    if (!tag) continue;
    const qParam = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const q = qParam ? Number(qParam.slice(2)) : 1;
    if (!Number.isFinite(q) || q <= 0) continue;
    if (!best || q > best.q) best = { tag, q };
  }
  if (!best || best.tag === '*') return 'it';
  return best.tag.split('-')[0] === 'it' ? 'it' : 'en';
}

function savedLang(cookie) {
  return (cookie ?? '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=(it|en)(?:;|$)`))?.[1] ?? null;
}

function fromThisSite(request, url) {
  if (request.headers.get('sec-fetch-site') === 'same-origin') return true;
  try {
    return new URL(request.headers.get('referer')).origin === url.origin;
  } catch {
    return false;
  }
}

/** Indirizzo a cui spostare la richiesta, oppure null. */
export function redirectFor(request) {
  const url = new URL(request.url);
  if (url.pathname !== '/' || !['GET', 'HEAD'].includes(request.method)) return null;
  if (url.searchParams.has('lang')) return null;
  if (BOTS.test(request.headers.get('user-agent') ?? '')) return null;
  if (fromThisSite(request, url)) return null;
  const lang = savedLang(request.headers.get('cookie')) ?? browserLang(request.headers.get('accept-language'));
  // I parametri (?ref= dell'amico, campagne) restano.
  return lang === 'en' ? `/en/${url.search}` : null;
}

export default {
  async fetch(request, env) {
    const location = redirectFor(request);
    if (location) {
      return new Response(null, {
        status: 302,
        headers: {
          Location: location,
          'Cache-Control': 'private, no-store',
          Vary: 'Accept-Language, Cookie',
          'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
          'X-Content-Type-Options': 'nosniff',
          'Referrer-Policy': 'strict-origin-when-cross-origin',
        },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
