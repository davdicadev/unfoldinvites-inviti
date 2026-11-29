# @unfold/templates

I template degli inviti. Ogni template è una cartella con:

| File | Cosa fa |
|---|---|
| `schema.json` | Schema dei contenuti (JSON Schema 2020-12 con indicazioni `x-*`): il wizard, la validazione e l'anteprima si generano da qui |
| `demo.json` | Contenuti di esempio, usati per la demo e come base delle bozze |
| `render.js` + `sections/` | Composizione pura contenuti → HTML (gira sul server) |
| `main.js` + `effects/` | Comportamenti nel browser: busta, animazioni, galleria, gratta e scopri, RSVP, musica |
| `styles/`, `assets/` | Stile e risorse fisse (colori, font e layout non si personalizzano) |
| `i18n/` | Testi fissi dell'interfaccia dell'invito, per lingua |

`core/` contiene ciò che vale per tutti i template: lingue (`l10n.js`), schema e validazione (`schema.js`), pagina completa con filigrana per l'anteprima (`document.js`).

**Aggiungere un template:** nuova cartella con gli stessi file, poi una riga in `index.js`. Il wizard non cambia.

**Testi in più lingue:** un testo traducibile (`x-localized` nello schema) è una stringa nella lingua principale oppure `{ "it": "…", "en": "…" }`.

**Più giorni:** `days` elenca da 1 a 3 giorni, uno è il grande giorno. Le sezioni legate a un evento (`welcome`, `ceremony`, `schedule`) hanno `day`: tra un giorno e l'altro compare un separatore.

Test: `npm test -w packages/templates`.
