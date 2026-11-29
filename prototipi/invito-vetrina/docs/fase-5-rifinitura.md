# Fase 5 — Rifinitura: risultati

## Musica
- Parte **solo** al tocco sulla busta. `play()` viene chiamato dentro il gesto, perché i browser bloccano l'audio senza un gesto dell'utente. La dissolvenza in entrata va da 0 a 0,6 in 2 s e comincia a 500 ms.
- Il volume è gestito con Web Audio (GainNode), perché su iOS `audio.volume` non si può modificare.
- Il bottone è da 44 px in basso a destra, con `aria-label` e `aria-pressed`:
  - in riproduzione mostra 3 barre animate, in pausa l'altoparlante barrato;
  - sulle sezioni Ardesia i colori si invertono.
- La scelta viene ricordata in `sessionStorage`.
- La musica si ferma quando la pagina va in background (`visibilitychange`) e riprende al ritorno.
- Il brano segnaposto è sintetizzato (vedi README).

## Movimento ridotto
- La busta diventa una dissolvenza di 400 ms; la musica parte comunque al tocco.
- Rivelazione e comparsa delle sezioni usano solo l'opacità, 300 ms.
- Le cifre del countdown cambiano istantaneamente; l'anello e il riflesso della busta restano fermi.
- Gratta e scopri: niente gesto, solo il bottone, con svelamento in dissolvenza.
- RSVP: sigillo e testo in dissolvenza, senza petali.

## Accessibilità
- axe-core: **0 violazioni gravi o critiche**, sia sulla busta sia sull'invito aperto. Lighthouse Accessibilità: **100**.
- Il contrasto dei colori del testo viene dalla tavola dello stile: 6,9:1 o più.
- Elementi reali (`button`, `a`, `input` con `label`, `fieldset`/`legend`) e focus visibile.
- Sotto la busta l'invito è `inert`; all'apertura il focus va al titolo con i nomi.
- Gli errori del modulo sono annunciati (`role="alert"`) e il focus va al primo campo da correggere.
- Visore delle foto con `<dialog>`, frecce da tastiera ed Esc; il focus torna alla foto.
- Nomi lunghi: il corpo si riduce invece di spezzare la parola.

## Prestazioni

| Metrica | Obiettivo | Misurato |
|---|---|---|
| Peso prima dell'apertura della busta (esclusi musica e galleria) | ≤ 1 MB | **314 KB** non compressi, 203 KB con gzip |
| Largest Contentful Paint su 4G (Lighthouse mobile) | ≤ 2,5 s | **1,9 s** |
| Lighthouse mobile · Prestazioni | ≥ 90 | **98–99** |
| Lighthouse mobile · Accessibilità | ≥ 90 | **100** |
| Animazioni | 60 fps su un telefono di fascia media | 60 fps a velocità normale; con CPU rallentata ×4: apertura 57 fps, scorrimento 50 fps* |

Lighthouse è stato misurato in locale con un server HTTP/2 + gzip, come GitHub Pages. Con un server HTTP/1.1 senza compressione le prestazioni scendono a 87, perché i circa 30 moduli JS restano in coda.

\*Misura fatta in Chromium headless, che disegna senza scheda grafica: su un telefono vero lo scorrimento usa la GPU. Va confermata sui dispositivi.

Interventi fatti:
- `modulepreload` di tutti i moduli e `preload` dei contenuti, così non c'è una catena di import; un test controlla che l'elenco resti completo;
- font ridotti ai caratteri latini e ospitati in locale;
- musica scaricata solo dopo il tocco; foto con `loading="lazy"`;
- gratta e scopri senza `getImageData`: la superficie grattata si calcola su una griglia;
- il bottone musica non fa hit-test durante lo scorrimento.

## Da fare sui dispositivi veri
- Safari iOS e Chrome Android, più almeno un Android economico.
- Apertura dal browser interno di WhatsApp e di Instagram: musica, vibrazione, copia dell'IBAN (c'è un fallback se manca la Clipboard API).
- Anteprima del link su WhatsApp. L'immagine Open Graph punta all'URL assoluto di GitHub Pages: se cambia l'indirizzo va aggiornata in `index.html`.
