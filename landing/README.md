# Landing lista d'attesa — unfoldinvites.com

Pagine statiche fatte con [Astro](https://astro.build), fedeli al design "Unfold — Landing lista d'attesa".
Le indicazioni di sviluppo sono in `SVILUPPO-LANDING.md` (fornito a parte).

## Comandi

```bash
cd landing
npm install
npm run dev      # anteprima locale su http://localhost:4321
npm run build    # pagine pronte in landing/dist
```

Per l'anteprima su GitHub Pages (sottocartella `landing/` del branch delle demo, con `noindex`):

```bash
PUBLIC_PREVIEW=1 BASE_PATH=/unfoldinvites-inviti/landing/ npm run build
```

## Dove sono le cose

| Cosa | File |
|---|---|
| Tutti i testi | `src/i18n/it.json` (l'inglese arriverà in `en.json`) |
| Impostazioni (Worker, soglia del contatore, posti gratuiti, indirizzo demo) | `src/config.ts` |
| Link alle demo di ogni collezione | `src/data/collections.ts` |
| Pagine | `src/pages/` (`/`, `/grazie`, `/termini`, `/privacy`, `/cookie`) |
| Stili | `src/styles/global.css` |
| Comportamenti (menu, filtri, tab, barra fissa, form) | `src/scripts/` |
| Screenshot delle demo | `src/assets/shots/` (esportati in AVIF/WebP alla build) |

## Stato

Fase 1 (pagine statiche) completata. Prossime fasi: animazioni, Worker + Brevo + Turnstile,
referral e contatore, versione inglese, SEO e test.

- Il form valida i campi ma non invia nulla finché `apiBase` in `src/config.ts` è vuoto.
- Il numero di coppie in lista e la barra dei posti restano nascosti finché non ci sono numeri reali.
- I riquadri ancora da riempire: video "Aprono la busta", screenshot dei tab "Tutto incluso", foto "Disegnati in Italia".
