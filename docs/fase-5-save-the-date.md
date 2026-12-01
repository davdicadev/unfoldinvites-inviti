# Fase 5 · Save the Date (prima parte)

I template definitivi (2 inviti e 3 Save the Date) arrivano dai design di Claude Design, seguendo la [checklist](https://claude.ai/artifact/RQWoo1gMSjz5sNQH9bCfy9). In attesa dei design, questa parte prepara il **prodotto Save the Date**, con un template provvisorio nello stile di Madreperla.

## Decisioni (1° dicembre)

| Tema | Decisione |
|---|---|
| Prodotto | Si compra a parte, con un suo codice regalo |
| Link | Indipendente da quello dell'invito: i due link restano separati |
| Durata | Completo fino al giorno delle nozze, poi pagina ricordo (nomi, data, ringraziamento) senza scadenza. L'invito resta completo 12 mesi dopo la festa, poi diventa ricordo nello stesso modo |
| Lingue | Fino a 3 |
| Musica | Tutta la libreria |
| Sconto con Complete | "Prezzo con Complete" in `/admin/prezzi`, mostrato a chi ha pubblicato un invito Complete. Sul catalogo compare come "29 € con l'invito Complete" |

## Come funziona

- **Template:** `madreperla-std` (`packages/templates/madreperla/std.js`) riusa CSS, animazioni e sezioni di Madreperla.
  - Ha uno schema suo: un giorno, sezioni copertina, countdown, "una foto e due parole", sezione libera e chiusura. Niente `tier` e niente RSVP.
  - Ha alcuni testi propri (busta, pagina ricordo).
  - Le definizioni delle sezioni sono identiche a quelle dell'invito; lo controlla un test.
- **Nuova bozza:** per il Save the Date non si scelgono giorni né versione, e l'inglese è disponibile.
- **Wizard:** stessi passi dell'invito, ma il passo "I vostri dati" ha solo la data del matrimonio, senza versione. I testi parlano di Save the Date.
- **Database:**
  - `private.invitation_expiry(prodotto, ultimo giorno)` calcola la scadenza per prodotto; `publish_invitation` e `republish_invitation` la usano.
  - `product_prices.complete_price_cents` vale solo per il Save the Date e deve essere più basso del listino; i cambi finiscono nel registro.
- **Catalogo:** due gruppi, "Inviti di matrimonio" e "Save the Date".
- **Pubblicazione:** il prezzo riservato compare se la coppia ha un invito Complete pubblicato. Le pagine "Pubblicate" ed "È online" usano i testi del Save the Date.
- **Testi per prodotto:** nei messaggi, la chiave `std.<chiave>` sostituisce `<chiave>` per il Save the Date (`src/lib/product-text.ts`).

## Test

- **Template** (`tests/std.test.js`): schema allineato all'invito, demo valida, bozza a un giorno, sezioni dell'invito rifiutate, 3 lingue al massimo, testi propri.
- **Database** (`supabase/tests/save_the_date.test.sql`):
  - niente tier;
  - codice del prodotto giusto;
  - scadenza al giorno delle nozze, mantenuta dalla ripubblicazione;
  - prezzo con Complete: solo admin, più basso del listino, solo per il Save the Date, nel registro.
- **E2E** (`tests/e2e/save-the-date.spec.ts`):
  - catalogo con prezzi;
  - una coppia con invito Complete crea il Save the Date, vede il prezzo riservato, il codice sbagliato viene rifiutato, pubblica;
  - gli ospiti lo vedono in due lingue e senza RSVP;
  - due link separati nell'area clienti.
