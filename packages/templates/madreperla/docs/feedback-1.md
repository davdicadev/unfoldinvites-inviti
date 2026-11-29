# Feedback 1 — modifiche

## Sigillo di ceralacca
Non si spezza più a metà. Ora si stacca dalla parte inferiore della busta e resta attaccato al lembo:

- **0–180 ms** · il sigillo si schiaccia sotto il dito.
- **180–500 ms** · si stacca dalla tasca: si solleva di 7 px, ruota di −3° e si ingrandisce del 4%. Dal bordo inferiore cadono 4 briciole e sulla busta resta una leggera impronta.
- **500–1300 ms** · il lembo si apre portando con sé il sigillo, che a metà corsa passa sul retro del lembo.

Questo sostituisce il fotogramma "Il sigillo si rompe" dello storyboard.

La ceralacca ha una resa più fotografica grazie a un filtro SVG:
- rilievo morbido sui bordi;
- monogramma e anelli impressi a stampo;
- riflesso lucido e una leggera grana della cera.

I colori restano quelli della tavola dello stile (Ceralacca).

## Texture di carta
`assets/textures/paper.jpg` (17 KB) e `paper-cotton.jpg` (11 KB) sono generate da `tools/make-textures.py`: macchiette, grana e fibre, ripetibili senza giunture.

Sono quasi bianche e si applicano in *multiply*, quindi i colori del design non cambiano. Si vedono su:
- busta, lembo e fodera;
- sfondo di ogni sezione;
- card, biglietto, riepilogo RSVP e riquadro dell'IBAN.

Se avete scansioni fotografiche di carta (ad esempio carta di cotone o carta a mano) con licenza d'uso, basta sostituire i due file con gli stessi nomi.

## Galleria
- **Visore a carosello:**
  - la foto segue il dito;
  - con uno spostamento oltre il 18% della larghezza, o con uno swipe veloce, passa alla foto successiva o precedente;
  - altrimenti torna al suo posto, con resistenza sulla prima e sull'ultima foto.
  - Restano le frecce (disattivate agli estremi), i tasti ← → e Esc.
- **Foto segnaposto in 4:3:** orizzontali da 1200×900 e verticali da 900×1200, alternate nella galleria. Nel visore si vedono intere, nella griglia sono ritagliate.
- **Caricamento:** nel visore si carica solo la foto visibile e le due vicine.
