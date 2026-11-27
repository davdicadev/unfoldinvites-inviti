# Unfold — invito vetrina (prototipo)

Prototipo dell'invito di matrimonio **Madreperla** (direzione A del design), livello Complete.
Pagina statica in HTML, CSS e JavaScript (moduli ES), senza build e senza dipendenze.

Linee guida: [`SVILUPPO-INVITO-VETRINA.md`](SVILUPPO-INVITO-VETRINA.md) · Progetto: [`CLAUDE.md`](CLAUDE.md) · Analisi del design: [`docs/fase-1-analisi.md`](docs/fase-1-analisi.md)

## Provarlo in locale

I moduli ES e `fetch` non funzionano aprendo il file con doppio clic: serve un piccolo server.

```bash
python3 -m http.server 8080
```

Poi apri <http://localhost:8080>. Parametri utili:

- `?open=1` salta la busta e mostra subito l'invito
- `?content=percorso/altro.json` carica contenuti diversi (test dei casi estremi)

## Pubblicazione di prova su GitHub Pages

1. Su GitHub: **Settings → Pages**
2. *Source*: **Deploy from a branch**
3. *Branch*: il branch del prototipo, cartella **/ (root)** → **Save**
4. Dopo circa un minuto l'invito è su `https://davdicadev.github.io/unfoldinvites-inviti/`

Il file `.nojekyll` evita che GitHub elabori i file.

## Struttura

```
index.html              pagina, meta Open Graph, noindex
src/
  main.js               avvio: carica contenuti e testi, compone, monta busta ed effetti
  render.js             composizione pura delle sezioni (stessa logica per build o Worker)
  content.json          TUTTI i contenuti dell'invito (testi, date, luoghi, foto, ordine)
  schema.json           bozza dello schema dei contenuti → base del wizard
  i18n/it.json          testi fissi dell'interfaccia
  sections/             una sezione = un modulo { meta, render(), enhance() }
  effects/              busta (fase 4: apertura, gratta e scopri, conferma RSVP, musica…)
  lib/                  escape HTML, ornamenti SVG, date, arco, countdown, calendario, RSVP
  styles/               tokens.css (design token), base.css, sections.css, effects.css
assets/
  fonts/                font ridotti ai caratteri latini (WOFF2) + licenze OFL
  photos/               illustrazioni segnaposto (SVG, generate da tools/make-placeholders.py)
  og-image.jpg          anteprima 1200×630 per WhatsApp
tools/                  script di sviluppo (screenshot, immagini)
```

### Regole del codice

- **Contenuti separati dal design.** Nessun testo dell'invito nel codice: tutto viene da `content.json` e `i18n/it.json`.
- **Sezioni indipendenti.** Ogni sezione si può togliere, riordinare o ripetere (la sezione libera) da `content.json` senza rompere la pagina. Se una sezione va in errore, le altre continuano a funzionare.
- **Escape di ogni contenuto.** I testi arriveranno dagli sposi: `lib/html.js` applica l'escape a ogni valore inserito.
- **Design token** in variabili CSS (`--color-*`, `--font-*`, `--space-*`, `--radius-*`, `--duration-*`, `--ease-*`).
- **Proprietà CSS logiche**, così la pagina regge l'arabo da destra a sinistra.
- **RSVP simulato.** `lib/rsvp-client.js` non invia nulla finché `content.rsvp.endpoint` è `null`. Con l'URL del Worker Cloudflare invierà la risposta senza cambiare il modulo.

## Strumenti

```bash
node tools/screens.mjs http://localhost:8080/ screens     # screenshot 390×844 di busta e sezioni
python3 tools/make-placeholders.py                         # rigenera le foto segnaposto
node tools/og.mjs http://localhost:8080/                   # rigenera og-image e apple-touch-icon
```

## Font

Pinyon Script, Cormorant Garamond, EB Garamond e Jost, sotto licenza SIL Open Font License 1.1 (testi in `assets/fonts/`).
Sono ridotti ai caratteri latini e ospitati in locale: nessuna richiesta a servizi esterni.
