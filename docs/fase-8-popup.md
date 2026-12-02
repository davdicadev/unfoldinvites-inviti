# Fase 8 · Save the Date 3D Pop-Up

Come per il Save the Date (fase 5), il prodotto è pronto con un template provvisorio. Il Pop-Up definitivo nascerà dallo storyboard dell'apertura in Claude Design: 5-6 fotogrammi, come nella [checklist](https://claude.ai/artifact/RQWoo1gMSjz5sNQH9bCfy9).

## Decisioni (2 dicembre)

- **Stesse regole del Save the Date:**
  - codice regalo e link suoi;
  - completo fino al giorno delle nozze, poi pagina ricordo;
  - fino a 3 lingue e tutta la libreria musicale;
  - niente RSVP.
- **Prezzo:** listino 59 €. Il "prezzo con Complete" esiste anche qui, vuoto finché l'admin non lo imposta.

## Il template provvisorio "Madreperla · 3D Pop-Up"

- **Sequenza di apertura** (`effects/popup.js`, circa 3,6 s):
  1. **Biglietto chiuso:** copertina con nomi, sigillo e data; tutto il biglietto si può toccare.
  2. **Al tocco:** il sigillo si schiaccia e la copertina si abbatte verso l'ospite, diventando il piano del biglietto; parte la musica.
  3. **Gli strati:** la scena si inclina e gli strati si alzano uno dopo l'altro, a profondità diverse. In fondo l'arco ritagliato, con "Save the Date" stampato nella finestra; in mezzo le rose a rilievo; davanti la targa con nomi e data.
  4. **La pagina:** il biglietto resta aperto per un momento, poi lascia il posto alla copertina della pagina.
  - Un secondo tocco salta alla fine. Con il movimento ridotto c'è solo una dissolvenza.
- **File:**
  - riusa schema, sezioni, stili e font del Save the Date Madreperla (`popup.template.js`, `schema.popup.json`, `demo.popup.json`);
  - in più ha `styles/popup.css` e l'avvio `main-popup.js`.
  - L'avvio comune è passato in `lib/boot.js`: la busta (`main.js`) e il pop-up cambiano solo la funzione di apertura.
- **Prestazioni**, con un processore 6 volte più lento e una rete 4G lenta:
  - pronto in circa 2,2 s, 254 KB;
  - apertura a 53-57 fotogrammi al secondo;
  - Lighthouse mobile: prestazioni 99, accessibilità 100.

## App e database

- **Catalogo:** terzo gruppo, "Save the Date 3D Pop-Up", con il suo prezzo.
- **Nuova bozza, wizard e pubblicazione:** come il Save the Date. Il nome del prodotto nella pagina "Pubblicate" è "Save the Date 3D Pop-Up".
- **Backoffice prezzi:** "Prezzo con l'invito Complete" anche per il Pop-Up.
- **Migrazione `20261204090000_popup.sql`:**
  - i template del codice (Madreperla, Save the Date, Pop-Up) esistono anche nel catalogo di produzione; prima erano solo nei dati di prova;
  - il prezzo con Complete vale anche per il Pop-Up.

## Test

- **Template:**
  - il Pop-Up è un prodotto a parte, con lo stesso schema del Save the Date;
  - la pagina carica `main-popup.js` e `popup.css`.
- **E2E (`save-the-date.spec.ts`):**
  - dal catalogo alla pubblicazione;
  - il codice del Save the Date normale viene rifiutato;
  - l'ospite apre il biglietto, gli strati si alzano e appare la pagina;
  - con il movimento ridotto c'è solo una dissolvenza.
