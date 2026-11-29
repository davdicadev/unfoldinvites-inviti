# Fase 1 — Analisi del design (direzione A · Madreperla)

Fonte: canvas Claude Design "Unfold — Invito vetrina", tavole `A-*` e `Main` (busta).
La direzione B (Inchiostro di lago) è esclusa.

---

## 1. Schermate e sezioni

| Tavola | Modulo proposto | Note |
|---|---|---|
| A · Busta chiusa (`Main`) | `effects/envelope` | Busta a tutto schermo, nomi, data, luogo, sigillo "G M", invito "Tocca il sigillo per aprire" |
| A · Copertina + countdown | `sections/cover` | Cornice ad arco, 5 rose a rilievo, nomi, data, luogo, countdown compatto, freccia giù |
| A · Countdown | `sections/countdown` | Sfondo Ardesia, 4 medaglioni perla, "al nostro sì", data e ora, "Salva la data" |
| A · Cerimonia e ricevimento | `sections/ceremony` | 2 card (orario, luogo, città, "Apri in Maps", "Calendario") |
| A · Programma della giornata | `sections/schedule` | Testata a tenda, timeline con fiorellini, ultimo punto pieno |
| A · Dress code | `sections/dresscode` | Arco, sigillo piccolo, 4 colori consigliati, colore da evitare |
| A · La nostra storia | `sections/story` | Foto ovale con cornice perla, testo, 2 foto ad arco |
| A · Sezione libera | `sections/free` | Riquadro con doppia cornice, etichetta, titolo, testo 1–8 righe, foto facoltativa |
| A · Galleria foto | `sections/gallery` | Da 3 a 12 foto, una grande + griglia 2 colonne, tessera "+N vedi tutte" |
| A · Regali | `sections/gifts` | Sfondo Ardesia, card Cipria con angoli tagliati, IBAN con "Copia", link lista nozze |
| A · Viaggio e alloggi | `sections/travel` | Illustrazione villa a linea, 3 righe con icona (dormire, arrivare, consigli) |
| A · Welcome party | `sections/welcome` | Card con testata Ardesia e lucine, quando/dove, Maps + Calendario |
| A · FAQ | `sections/faq` | Fisarmonica, prima voce aperta |
| A · Gratta e scopri (3 stati) | `sections/scratch` + `effects/scratch` | Arco con patina; stati intatto / a metà / svelato; poi "Conferma la presenza" |
| A · RSVP (modulo, errore, conferma) | `sections/rsvp` + `effects/rsvp-confirm` | Nome, sì/no, accompagnatori (stepper), allergie, messaggio |
| A · Chiusura + firma | `sections/closing` *(non elencata nelle linee guida)* | Testata Ardesia con onda, sigillo perla, frase, firma degli sposi, "creato con Unfold" |
| A · Bottone musica e firma | `effects/music` | Bottone 44 px in basso a destra, 3 stati |
| Storyboard, Note per lo sviluppo, Tavola dello stile | — | Valori per token e animazioni |

## 2. Design token (dalla Tavola dello stile)

**Colori**

| Token | Valore | Uso |
|---|---|---|
| `--color-pearl` | `#F7F3ED` | Sfondo sezioni (riflessi `#F1E4EA` rosa, `#E4E9F2` azzurro) |
| `--color-ivory` | `#FBF8F3` | Card, campi, biglietto (campi: `#FFFDF9`) |
| `--color-shell` / `--color-thread` | `#E8DCCB` / `#D8CAB5` | Solo decoro: rilievi, cornici, divisori |
| `--color-slate` | `#3E4E6B` | Nomi, titoli, bottoni, sezioni scure (7,6:1) |
| `--color-ink` / `--color-ink-soft` | `#3A3632` / `#4F4740` | Paragrafi (10,8:1 / 8,2:1) |
| `--color-taupe` | `#5E5245` | Etichette in maiuscoletto (6,9:1) |
| `--color-wax-*` | `#E3D3BA` → `#C2A988` → `#9C8263` | Sigillo e patina; mai per testo |
| `--color-powder` | `#F6EAE5` | Card Regali |
| `--color-error` / `--color-error-bg` | `#8B2F2F` / `#F6E7E3` | Sempre con icona e testo |
| `--color-on-slate` | `#F4EEE6` / `#E6EAF1` | Testo su Ardesia |
| `--color-signature` | `#6B6058` | Firma Unfold (5,5:1) |

**Tipografia** (Google Fonts, licenza OFL, si possono ospitare in proprio):
- **Pinyon Script 400**: solo nomi e titoli brevi, 48–58 px, interlinea 1,05.
- **Cormorant Garamond 500 / italic 400**: orari 28–40, date 22–24, frasi 19–24.
- **EB Garamond 400 / 500**: testo 17–18 px, interlinea 1,55, minimo 16 px.
- **Jost 400 / 500**: etichette 12 px con spaziatura 0,28 em, bottoni 13 px con spaziatura 0,08–0,14 em.

**Raggi:** 2 px per bottoni e campi, 4 px per le card.
**Durate e curve:** vedi §4.

## 3. Asset

Nel design tutti gli ornamenti sono SVG in linea. Li estraggo in file separati, ricolorabili e ottimizzati con SVGO:
`rosa-rilievo.svg`, `rosa-linea.svg`, `divisore-foglie.svg`, `cornice-arco.svg` (si allunga solo in verticale), `sigillo.svg` (monogramma dinamico), `tenda.svg`, `villa-linea.svg`, `fiore-timeline.svg`, `onda.svg`, `lucine.svg`, `petalo.svg`, `stellina.svg`, più le icone a tratto (Maps, calendario, copia, letto, auto, stella, mano, busta, musica).

Le texture perla sono 3 gradienti radiali in CSS; la patina del gratta e scopri si disegna su canvas 2D.

**Mancano:** foto (solo segnaposto `[FOTO]`), brano musicale, immagine Open Graph, favicon.

## 4. Animazioni (dallo Storyboard e dalle Note per lo sviluppo)

| Momento | Valori |
|---|---|
| Busta in attesa | Anello `scale 1→1.25`, `opacity .5→0`, 1600 ms, ripete ogni 2,4 s, `ease-in-out`; riflesso `translateX −40%→40%` in 6 s |
| Tocco sul sigillo, 0–180 ms | Sigillo `scale 1→.94→1`, `(.3,0,.2,1)`; anello → 0 in 150 ms; nomi → 0,6; `vibrate(10)` |
| Rottura del sigillo, 180–600 ms | 2 metà (clip-path): X ±16 px, Y +40 px, rotate ∓10°, opacity → 0, 420 ms, `(.4,0,.7,.2)`; 3–4 briciole Y +60 px in 380 ms |
| Apertura del lembo, 500–1300 ms | `rotateX 0→180°`, origin top, perspective 1200 px, 800 ms, `(.65,0,.35,1)`; a 90° passa dietro il biglietto; ombra .25→0 |
| Musica, da 500 ms | Volume 0 → 0,6 in 2000 ms, lineare |
| Uscita del biglietto, 1200–2300 ms | `translateY 0→−360px`, 1100 ms, `(.22,1,.36,1)`; busta Y +160 px e opacity → 0 da 1900 ms in 500 ms, `ease-in` |
| Copertina, 2100–3200 ms | Biglietto `scale .86→1`, 700 ms, `(.16,1,.3,1)` |
| Rivelazione | Righe in sequenza `opacity 0→1`, Y 12→0, 600 ms, ritardo 120 ms, `(.22,1,.36,1)` |
| Cifre del countdown | Solo la cifra che cambia: `translateY −100%→0` in maschera, 400 ms, `(.3,0,.2,1)` |
| Comparsa delle sezioni | IO al 20%, una volta; ordine etichetta → titolo → ornamento → testo → bottoni; Y 24→0, 600 ms, ritardo 90 ms |
| Gratta e scopri | `destination-out`, pennello 44 px; al 55% patina → 0 e 5 stelline `scale 0→1`, 500 ms, `ease-out` |
| Conferma RSVP | 0–300 ms caricamento e modulo fuori (Y −16); 300–900 ms sigillo col cuore `scale 1.4→.95→1`, `(.34,1.56,.64,1)`; 900–1400 ms testo e riepilogo, 6 petali Y +60, ±40°, 1800 ms |
| Bottone musica | 3 barre `scaleY .3→1`, sfasate di 150 ms, 900 ms in loop |
| Salto | Secondo tocco durante l'apertura → copertina, dissolvenza 250 ms |
| Movimento ridotto | Apertura = dissolvenza di 400 ms; rivelazione e comparsa = sola opacità in 300 ms; cifre istantanee; gratta → bottone "Scopri la sorpresa"; RSVP senza petali |

Durata totale dell'apertura ≈ 3,2 s, dentro la forbice 2,5–4 s delle linee guida. Si animano solo `transform` e `opacity`: niente GSAP, bastano CSS e Web Animations API.

## 5. Stack scelto

**Vite + TypeScript, senza framework, con prerender a build time.**

- Ogni sezione è un modulo con due funzioni:
  - `render(data, t) → string`: pura, eseguibile anche in Node;
  - `enhance(el)`: facoltativa, aggiunge il comportamento.
- In build un piccolo plugin Vite legge `content.json` e scrive l'HTML statico: i contenuti sono visibili subito, il JS serve solo per busta, effetti e RSVP. Il risultato è un LCP basso e un peso minimo.
- Le stesse funzioni `render` girano anche nel browser. Così la futura anteprima del wizard e un Worker Cloudflare possono generare la pagina con lo stesso codice, senza React.
- React aggiungerebbe circa 45 KB e un'idratazione che non serve a una pagina quasi tutta statica. Lo terrei per il wizard, non per il template.

---

## 6. Cose mancanti o ambigue: da decidere prima della fase 2

1. **CLAUDE.md del progetto**: le linee guida lo citano, ma nel repo non c'è.
2. **Ordine delle sezioni**: il design non lo stabilisce. Proposta: Busta → Copertina → Gratta e scopri → Countdown → Cerimonia → Programma → Welcome party → Dress code → Storia → Galleria → Viaggio → Regali → FAQ → RSVP → Sezione libera → Chiusura.
3. **Countdown doppio**: la copertina ha già un countdown compatto e c'è anche la sezione Countdown. Li teniamo entrambi?
4. **Altezza delle sezioni**: le tavole sono alte 844 px. Busta e copertina occupano tutto lo schermo (`100svh`). Proposta per le altre: altezza naturale con margini ampi, non una schermata ciascuna.
5. **Evento passato**: il messaggio alternativo non è disegnato. Proposta: "Ci siamo sposati!" in Pinyon al posto delle cifre.
6. **Galleria**:
   - l'ingrandimento ("Tocca una foto per ingrandirla") non è disegnato. Proposta: visore a tutto schermo su Ardesia, con frecce, chiudi e swipe;
   - sono descritti solo i layout con 3 e con 12 foto. Proposta per 4–11: una grande + griglia, tessera "+N" oltre le 6 visibili.
7. **Contenuti segnaposto**: Welcome party, Viaggio, Sezione libera e 5 risposte delle FAQ su 6 hanno testi `[tra parentesi]`. Per il prototipo li riempio con testi verosimili su Bellagio, oppure lasciamo i segnaposto?
8. **Icona della musica**: nelle sezioni il bottone mostra un altoparlante con onde; la tavola Musica dice "3 barre" in riproduzione e "altoparlante barrato" in pausa. Proposta: seguire la tavola Musica.
9. **Bottone accessibile del gratta e scopri**: le linee guida dicono "Rivela", il design "Scopri la sorpresa". Proposta: il testo del design.
10. **Barra di avanzamento al 45%** nello stato 2 del gratta e scopri: fa parte dell'interfaccia o è un'annotazione? Proposta: la mostro, sottile.
11. **RSVP**:
    - numero massimo di accompagnatori;
    - se si risponde "No", nascondere accompagnatori e allergie (proposta: sì);
    - nome degli accompagnatori (proposta: non chiederlo);
    - messaggio di conferma per chi risponde "No" (non disegnato; proposta: "Ci mancherai, Anna" con lo stesso sigillo);
    - "Modifica la risposta" riapre il modulo già compilato.
12. **"Calendario" e "Salva la data"**: proposta di generare un file `.ics` nel browser, senza servizi esterni.
13. **Firma "creato con Unfold"**: compare anche in fondo alla tavola Cerimonia. Proposta: solo nella Chiusura, come indica la tavola Musica e firma. Manca l'URL della home di Unfold.
14. **Fodera del lembo**: il colore non è indicato. Proposta: Cipria `#F6EAE5` con riflesso perla.
15. **Feedback di "Copia IBAN"**: non è disegnato. Proposta: l'etichetta diventa "COPIATO" per 2 s, annunciata con `aria-live`.
16. **Musica di prova**: non ho un brano con licenza chiara. Mi mandi un MP3, oppure ne genero uno segnaposto (pianoforte sintetizzato, 70–80 BPM)?
17. **Immagine Open Graph e favicon**: non sono disegnate. Proposta: OG = busta chiusa ritagliata a 1200×630 con nomi e data; favicon = sigillo "G M".
18. **Sezione libera**: si può ripetere più volte nella stessa pagina? Proposta: sì, è un array nello schema.
19. **Pubblicazione (fase 6)**: serve un account Vercel o Cloudflare Pages collegato, oppure un token che posso usare da qui.
