# Landing lista d'attesa — unfoldinvites.com

Pagine statiche fatte con [Astro](https://astro.build), fedeli al design "Unfold — Landing lista d'attesa".
Le indicazioni di sviluppo sono in `SVILUPPO-LANDING.md` (fornito a parte).

## Comandi

```bash
cd landing
npm install
npm run dev      # anteprima locale su http://localhost:4321
npm run build    # pagine pronte in landing/dist
npm run test:e2e # test di accettazione sulla build (Worker simulato; serve Playwright)
npm run og       # rigenera le anteprime social public/og-it.jpg e og-en.jpg e public/logo-512.png
```

Per l'anteprima su GitHub Pages (sottocartella `landing/` del branch delle demo, con `noindex`):

```bash
PUBLIC_PREVIEW=1 SITE_URL=https://davdicadev.github.io BASE_PATH=/unfoldinvites-inviti/landing/ npm run build
```

## Dove sono le cose

| Cosa | File |
|---|---|
| Tutti i testi | `src/i18n/it.json` e `src/i18n/en.json` (stessa struttura) |
| Percorsi delle pagine per lingua | `src/i18n/index.ts` (`paths`) |
| Impostazioni (Worker, soglia del contatore, posti gratuiti, indirizzo demo) | `src/config.ts` |
| Link alle demo di ogni collezione | `src/data/collections.ts` |
| Pagine | `src/views/` (contenuto, uno per tipo di pagina) e `src/pages/` (una per lingua: `/`, `/grazie`, `/termini`, `/privacy`, `/cookie` e `/en/`, `/en/thanks`, `/en/terms`, `/en/privacy`, `/en/cookies`) |
| Stili | `src/styles/global.css` |
| Comportamenti (menu, filtri, tab, barra fissa, form) | `src/scripts/` |
| Screenshot delle demo | `src/assets/shots/` (esportati in AVIF/WebP alla build) |
| Lingua alla prima visita (home) | `edge/index.js` |
| Worker della lista d'attesa (Cloudflare) | `worker/` (istruzioni in `worker/README.md`) |

## Stato

- Fase 1 (pagine statiche): fatta.
- Fase 2 (animazioni): fatta. CSS in fondo a `src/styles/global.css`, comportamenti in `src/scripts/landing.ts`.
  Solo `transform` e `opacity`; con "riduci movimento" restano semplici dissolvenze.
- Fase 3 (Worker + Brevo + Turnstile): fatta e online. Iscrizione, email di conferma e pagina
  "Iscrizione confermata" provate end-to-end sull'anteprima (dettagli in `worker/README.md`).
  Dal lancio (18/12/2026) `SITE_URL` del Worker è `https://unfoldinvites.com`.
- Fase 4 (referral e contatore): fatta. Il Worker risponde a `GET /api/count` (coppie confermate,
  in cache 10 minuti, `null` sotto la soglia di 50) e `GET /api/referrals?code=` (amici confermati dal link
  personale, in cache 5 minuti). La landing mostra "Già N coppie in lista" solo dalla soglia in su.
- Fase 5 (versione inglese): pagine `/en/…`, `hreflang`, selettore IT/EN e `?lang=en` (porta alla pagina
  nell'altra lingua mantenendo `?ref=`). Le demo puntano alle versioni `-en` dove esistono.
  Il Worker usa i modelli Brevo `_EN` (se impostati, altrimenti quelli italiani) e rimanda a `/en/thanks/`.
- Fase 6 (SEO e test):
  - Title, description, canonical, `hreflang`, Open Graph e Twitter Card con anteprima 1200×630
    (provvisoria, composta dagli screenshot delle demo: `npm run og`), `robots.txt` e `sitemap.xml`.
  - Dati strutturati `Organization` e `FAQPage` (dalle domande frequenti di `it.json`/`en.json`).
  - CSP rigorosa nel `<meta>` (hash calcolati da Astro, `astro.config.mjs`), senza `style=""` nelle pagine.
    Header di sicurezza per la produzione in `public/_headers` (HSTS, nosniff, Referrer-Policy, frame-ancestors…).
  - Analytics senza cookie: pagine viste con il contatore anonimo del Worker (sempre attivo) e Cloudflare Web Analytics
    (`webAnalyticsToken` in `src/config.ts`) solo dopo "Accetta" sul banner (`src/scripts/consent.ts`),
    eventi tramite il Worker (`/api/event`, vedi `worker/README.md`).
  - Lighthouse mobile: prestazioni 97–100, accessibilità 100, best practice 96–100, SEO 100
    (la pagina /grazie ha `noindex` di proposito).

Note:
- Il form valida i campi ma non invia nulla finché `apiBase` in `src/config.ts` è vuoto.
- Il controllo anti-robot (Turnstile) si carica solo quando il form si avvicina, e compare solo se serve.
  La CSP ammette `https://challenges.cloudflare.com` in `script-src` e `frame-src`, come chiede Cloudflare.
- Nuovi servizi esterni (script, iframe, chiamate) vanno aggiunti alla CSP in `astro.config.mjs`.
- Il numero di coppie in lista e la barra dei posti restano nascosti finché non ci sono numeri reali.
- Immagini ricavate dalle demo vere: copertine (`src/assets/shots/`), screenshot dei tab (`src/assets/tabs/`),
  anteprime lunghe per il passaggio del mouse e video dell'apertura della busta (`public/media/`).
- Manca ancora la foto "Disegnati in Italia".

## Da fare dopo il lancio

- Profili Instagram e YouTube: quando esistono, inserire gli indirizzi in `social` (`src/config.ts`);
  la colonna "Seguici" del piè di pagina ricompare da sola.

## Browser supportati

Chrome, Edge, Firefox (ultime 3 versioni ed ESR), Safari e Safari iOS dalla 15, Chrome per Android,
Samsung Internet dalla 20 (lista in `browserslist`, `package.json`). Alla build il CSS riceve i prefissi
necessari (Lightning CSS) e il JavaScript resta in ES2021.

La versione mobile regge da 320 px di larghezza in su: nessun elemento esce dallo schermo, i testi
lunghi dei bottoni vanno a capo e i titoli si riducono sugli schermi stretti.
