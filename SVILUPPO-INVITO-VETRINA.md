# Sviluppo dell'invito vetrina Unfold — linee guida per Claude Code

Questo file accompagna il design dell'invito creato in Claude Design. Leggilo **insieme** al CLAUDE.md del progetto.
Se c'è un conflitto, sull'aspetto visivo prevale il **design allegato**, su prodotto e architettura prevale il **CLAUDE.md**.

---

## 1. Obiettivo

Trasformare il design in un **prototipo funzionante dell'invito vetrina**: una pagina mobile, animata, da aprire sul telefono e da mandare via WhatsApp.
Il prototipo serve a validare l'**effetto wow** prima di costruire la piattaforma.

**Nel prototipo:** l'invito completo (livello Complete) con tutte le sezioni, le animazioni, la musica, il gratta e scopri e l'RSVP simulato.
**Fuori dal prototipo:** login, wizard, database, pagamenti, backoffice. L'RSVP non salva nulla su un server.

Il codice va però scritto per diventare, subito dopo, il **primo template ufficiale a schema** (vedi sezione 4).

---

## 2. Come procedere (fermati alla fine di ogni fase)

1. **Analisi del design.** Elenca le schermate, le sezioni, i colori, i font, gli asset e le animazioni che trovi. Segnala cosa manca o è ambiguo e **chiedi** prima di inventare.
2. **Fondamenta.** Struttura del progetto, design token, font, layout mobile, contenuti caricati da `content.json`.
3. **Sezioni statiche.** Tutte le sezioni fedeli al design, senza animazioni.
4. **Momenti wow.** Busta e apertura, rivelazione e countdown, gratta e scopri, conferma RSVP, comparsa allo scorrere.
5. **Rifinitura.** Musica, movimento ridotto, accessibilità, prestazioni, test su dispositivi.
6. **Pubblicazione di prova** su un URL temporaneo (es. anteprima Vercel o Cloudflare Pages) per provarlo sul telefono.

---

## 3. Stack del prototipo

- Pagina **statica**: HTML, CSS e JavaScript/TypeScript, con build Vite. Nessun framework obbligatorio.
  - In alternativa, se semplifica il passaggio al template ufficiale: componente React renderizzato in **HTML statico** (Vite + React, output statico). Scegli una delle due strade e motivala nella fase 1.
- Animazioni: **CSS + Web Animations API** come prima scelta. Usa una libreria (es. GSAP) solo se una sequenza lo richiede davvero, e spiega perché.
- Nessuna chiamata a servizi esterni, tranne i font. Meglio ancora se i font sono **self-hosted e ridotti** ai caratteri usati.

---

## 4. Struttura del codice (pronta per diventare un template)

- **Contenuti separati dal design.** Tutto il testo, le date, i luoghi, le foto e l'ordine delle sezioni stanno in `content.json`. Nessun testo dell'invito scritto nel codice.
- **Una sezione = un componente/modulo** indipendente, che funziona in qualsiasi ordine e si può togliere senza rompere la pagina.
- **Schema.** Scrivi una prima bozza di `schema.json` che descrive i campi di ogni sezione (tipo, obbligatorio/facoltativo, lunghezza massima, numero di foto). Sarà la base del wizard.
- **Design token** in variabili CSS (`--color-*`, `--font-*`, `--space-*`, `--radius-*`, `--duration-*`, `--ease-*`), presi dalla tavola dello stile del design.
- **Lingue:** i testi fissi dell'interfaccia (es. "Conferma", "Apri in Maps") vanno in un file di traduzioni `it.json`. Usa proprietà CSS logiche (`margin-inline-start`, ecc.) così la pagina regge l'arabo da destra a sinistra.

Struttura indicativa:

```
/src
  /sections      (cover, countdown, ceremony, schedule, dresscode, story, free, rsvp, gallery, gifts, travel, welcome, faq, scratch)
  /effects       (envelope, reveal-on-scroll, scratch, rsvp-confirm, music)
  /styles        (tokens.css, base.css)
  /i18n          (it.json)
  content.json
  schema.json
/public/assets   (ornamenti SVG, texture, foto segnaposto, musica di prova)
```

---

## 5. I momenti wow: come realizzarli

Rispetta **durate, curve e sequenze annotate nello storyboard del design**. Se un valore manca, proponilo e chiedi conferma.

### 5.1 Busta e apertura
- La busta chiusa occupa tutto lo schermo e mostra i nomi. Un'indicazione discreta invita a toccare il sigillo.
- Al tocco: sigillo che si rompe → lembo che si apre (rotazione 3D con `perspective`) → biglietto che esce → copertina a tutto schermo. Durata totale 2,5–4 s.
- Un secondo tocco durante l'animazione la **salta** e porta subito alla copertina.
- La musica parte **solo** a questo tocco: i browser bloccano l'audio senza un gesto dell'utente.
- Prima dell'apertura la pagina non scorre; dopo, lo scorrimento si sblocca.

### 5.2 Rivelazione e countdown
- Nomi e data entrano in sequenza, come da storyboard.
- Countdown con giorni, ore, minuti e secondi, aggiornato ogni secondo. A evento passato mostra un messaggio alternativo (es. "Ci siamo sposati!").

### 5.3 Comparsa delle sezioni allo scorrere
- `IntersectionObserver`; dissolvenza + piccolo movimento verso l'alto (400–700 ms), ogni elemento una volta sola.
- Niente librerie di scroll pesanti.

### 5.4 Gratta e scopri
- `<canvas>` sopra il contenuto, patina come da design. Si gratta con dito o mouse (Pointer Events), tratto morbido.
- Il canvas va dimensionato tenendo conto della densità di pixel (`devicePixelRatio`).
- Oltre una soglia (es. 50–60% di superficie grattata) il resto si dissolve e scatta una micro-celebrazione.
- Durante lo sfregamento la pagina non deve scorrere (`touch-action: none` solo sull'area).
- Accessibilità: un bottone "Rivela" per chi non può o non vuole grattare.

### 5.5 RSVP simulato
- Modulo: nome, presenza sì/no, accompagnatori, allergie, note. Validazione con messaggi chiari.
- All'invio: animazione di conferma come da design. Nessun dato salvato, al massimo nella memoria della pagina.
- Il modulo va scritto in modo che, più avanti, l'invio si colleghi al Worker Cloudflare senza riscriverlo.

### 5.6 Musica
- Bottone play/pausa sempre raggiungibile, con stato chiaro ed `aria-label`.
- La musica si ferma quando la pagina va in background (`visibilitychange`).
- File audio leggero (MP3/AAC, ≤ 2–3 MB). Per il prototipo va bene un brano segnaposto.

---

## 6. Movimento ridotto e accessibilità

- Con `prefers-reduced-motion: reduce` le animazioni diventano semplici dissolvenze: niente rotazioni 3D, parallasse o movimenti ampi.
- Elementi interattivi reali (`<button>`, `<a>`, `<input>` con `<label>`), focus visibile, ordine di tabulazione logico.
- Contrasto testo ≥ 4,5:1 anche sopra texture e foto; testo dei paragrafi ≥ 16 px; aree toccabili ≥ 44 px.
- Le decorazioni SVG hanno `aria-hidden="true"`; le foto hanno un testo alternativo.
- Calligrafia solo per nomi e titoli brevi, come da design.

---

## 7. Prestazioni (target)

L'invito si apre spesso da WhatsApp, con una connessione mobile e su telefoni economici.

| Metrica | Obiettivo |
|---|---|
| Peso iniziale prima dell'apertura della busta (esclusi musica e galleria) | ≤ 1 MB |
| Largest Contentful Paint su 4G | ≤ 2,5 s |
| Animazioni | 60 fps su un telefono di fascia media |
| Lighthouse mobile (prestazioni e accessibilità) | ≥ 90 |

- Anima solo `transform` e `opacity`; evita sfocature grandi, ombre animate e video di sfondo.
- Immagini in AVIF/WebP con dimensioni responsive, caricamento differito sotto la piega.
- SVG ottimizzati (SVGO). Font in WOFF2, ridotti, con `font-display: swap`.
- Musica e galleria si caricano solo dopo l'apertura della busta.

---

## 8. Condivisione e anteprima

- Meta Open Graph con titolo ("Giulia & Marco — 12 giugno 2027"), descrizione e immagine di anteprima 1200×630, così il link su WhatsApp mostra una bella card.
- `<meta name="robots" content="noindex">`.
- Favicon e colore della barra del browser (`theme-color`) coerenti con il design.

---

## 9. Test

- **Dispositivi:** Safari iOS e Chrome Android, più almeno un telefono Android economico. Anche aperto dal browser interno di WhatsApp e Instagram.
- **Automatici (Playwright):** screenshot a 390×844 di ogni sezione; test di apertura della busta, gratta e scopri (incluso il bottone "Rivela"), validazione e conferma dell'RSVP, movimento ridotto.
- **Contenuti estremi:** nomi lunghi, testi lunghi, nessuna foto, 12 foto, sezioni in ordine diverso, sezioni tolte.
- **Lighthouse mobile** con i target della sezione 7.

---

## 10. Criteri di accettazione

Il prototipo è pronto quando:
- [ ] È fedele al design su tutte le schermate a 390 px di larghezza
- [ ] L'apertura della busta segue lo storyboard e si può saltare
- [ ] Gratta e scopri, countdown, RSVP simulato e musica funzionano su iOS e Android
- [ ] Movimento ridotto e accessibilità rispettati
- [ ] Target di prestazioni raggiunti
- [ ] Tutti i contenuti arrivano da `content.json` e la bozza di `schema.json` copre ogni sezione
- [ ] È pubblicato su un URL di prova apribile da WhatsApp

---

## 11. Regole di lavoro

- Fermati alla fine di ogni fase e mostra cosa hai fatto (screenshot o URL di prova).
- Non inventare elementi di design che non ci sono: **chiedi**.
- Nessun asset preso dal web senza licenza chiara; ornamenti e texture vengono dal design.
- Commit piccoli e descrittivi.
