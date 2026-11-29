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
  effects/              busta, comparsa allo scorrere, gratta e scopri, conferma RSVP, musica
  lib/                  escape HTML, ornamenti SVG, date, arco, countdown, calendario, RSVP
  styles/               tokens.css (design token), base.css, sections.css, effects.css
assets/
  fonts/                font ridotti ai caratteri latini (WOFF2) + licenze OFL
  photos/               illustrazioni segnaposto in 4:3, orizzontali (-o) e verticali (-v) (tools/make-placeholders.py)
  textures/             carta e carta di cotone, generate da tools/make-textures.py (multiply)
  og-image.jpg          anteprima 1200×630 per WhatsApp
tests/                  test Playwright (node --test) e contenuti estremi
tools/                  script di sviluppo (screenshot, fotogrammi, fps, immagini, musica)
```

### Regole del codice

- **Contenuti separati dal design.** Nessun testo dell'invito nel codice: tutto viene da `content.json` e `i18n/it.json`.
- **Sezioni indipendenti.** Ogni sezione si può togliere, riordinare o ripetere (la sezione libera) da `content.json` senza rompere la pagina. Se una sezione va in errore, le altre continuano a funzionare.
- **Escape di ogni contenuto.** I testi arriveranno dagli sposi: `lib/html.js` applica l'escape a ogni valore inserito.
- **Design token** in variabili CSS (`--color-*`, `--font-*`, `--space-*`, `--radius-*`, `--duration-*`, `--ease-*`).
- **Proprietà CSS logiche**, così la pagina regge l'arabo da destra a sinistra.
- **RSVP simulato.** `lib/rsvp-client.js` non invia nulla finché `content.rsvp.endpoint` è `null`. Con l'URL del Worker Cloudflare invierà la risposta senza cambiare il modulo.

## Test

```bash
npm install          # solo axe-core e playwright (dipendenze di sviluppo)
npm test             # 24 test con Playwright su Chromium, viewport 390×844
```

I test avviano da soli un server statico e coprono:

- screenshot di busta e sezioni in `tests/output/`;
- apertura della busta, salto col secondo tocco, focus sulla copertina, musica che parte al tocco;
- gratta e scopri, sia col gesto sia col bottone "Scopri la sorpresa";
- RSVP: validazione, invio, conferma, modifica, risposta "No", limiti degli accompagnatori;
- musica: pausa e scelta ricordata nella sessione;
- FAQ, copia dell'IBAN, visore della galleria;
- movimento ridotto;
- contenuti estremi: nomi lunghi, nessuna foto, 3 foto, ordine diverso, sezioni tolte, solo livello Essential, due sezioni libere, evento passato, lingua da destra a sinistra;
- larghezza 320 px;
- accessibilità con axe-core (nessuna violazione grave);
- peso iniziale ≤ 1 MB;
- precaricamento di tutti i moduli JS.

Se il browser della build di Playwright non è installato, test e strumenti usano `PW_CHROMIUM` o `/opt/pw-browsers/chromium`.

## Strumenti

```bash
node tools/screens.mjs http://localhost:8080/ screens     # screenshot 390×844 di busta e sezioni
node tools/frames.mjs http://localhost:8080/ frames       # fotogrammi dell'apertura (rallentata ×4)
node tools/fps.mjs http://localhost:8080/ 4               # fluidità con CPU rallentata ×4
python3 tools/make-placeholders.py                         # rigenera le foto segnaposto
python3 tools/make-textures.py                             # rigenera le texture di carta
TIMES=0,170,350,550 node tools/frames.mjs                  # fotogrammi a istanti scelti
python3 tools/make-music.py                                # rigenera il brano segnaposto (ffmpeg)
node tools/og.mjs http://localhost:8080/                   # rigenera og-image e apple-touch-icon
```

## Musica

`assets/audio/placeholder-piano.mp3` è un brano segnaposto **sintetizzato da zero** da `tools/make-music.py` (nessun campione o brano esterno, quindi nessun diritto di terzi):

- pianoforte con archi leggeri, 72 BPM, 53 s in loop senza stacchi;
- MP3 a 128 kbps, 854 KB;
- si scarica solo dopo il tocco sulla busta.

Nella piattaforma la musica arriverà dalla libreria Unfold.

## Font

Pinyon Script, Cormorant Garamond, EB Garamond e Jost, sotto licenza SIL Open Font License 1.1 (testi in `assets/fonts/`).
Sono ridotti ai caratteri latini e ospitati in locale: nessuna richiesta a servizi esterni.
