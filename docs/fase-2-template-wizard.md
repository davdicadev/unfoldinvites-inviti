# Fase 2 · Template a schema, wizard e anteprima

## Cosa c'è

**Template a schema** (`packages/templates`)
- Madreperla (il prototipo dell'invito vetrina) è il primo template ufficiale.
- Lo schema v2 descrive:
  - **giorni di festa**: da 1 a 3, uno è il grande giorno;
  - **lingue**: la prima è la principale;
  - **testi traducibili**: una stringa oppure `{ it, en }`;
  - **pagine legate a un giorno**;
  - etichette italiane per ogni campo.
- Dallo schema si generano wizard, validazione (Ajv) e anteprima.
- **Regole di prodotto controllate:**
  - Essential: 1 lingua e niente pagine Complete;
  - Complete: fino a 3 lingue;
  - un solo grande giorno;
  - copertina sempre prima e chiusura sempre ultima.
- La pagina dell'invito si genera sul server (`renderDocument`). Nel browser il template accende busta, animazioni, galleria, gratta e scopri, RSVP e musica.
- Tra un giorno e l'altro dell'invito compare un separatore: "Giorno 1 di 2", data e nome del giorno.

**Wizard** (`/area/inviti/<id>/modifica/<passo>`)
1. **I giorni:** sposi, monogramma, durata della festa (1/2/3 giorni). Spostando la data di un giorno si spostano anche gli orari delle sue pagine. Poi lingue e versione.
2. **Le pagine:** accendere, spegnere, riordinare, legare a un giorno, aggiungere; ogni pagina ha i suoi campi, generati dallo schema.
3. **Le foto:** caricamento con ricodifica sul server (WebP, massimo 2000 px, niente EXIF/GPS) nello storage privato.
4. **La musica:** brani della libreria, ascolto, limiti per versione.
5. **Le traduzioni:** elenco dei testi ancora da tradurre, lingua per lingua (scritte a mano; l'AI arriverà dopo).
6. **Il link:** controllo di disponibilità (link riservati e già presi) e riepilogo.

Altri comportamenti:
- **Salvataggio automatico.** Se lo stesso invito viene modificato in un'altra scheda, non si sovrascrive.
- **Su desktop** il telefono accanto al modulo mostra l'invito aggiornato a ogni salvataggio.

**Altre pagine**
- Catalogo e pagina del template, con la demo interattiva (la busta si apre).
- "Iniziate da qui": crea la bozza con nomi, data, giorni, lingue e versione.
- Anteprima a schermo intero con filigrana "Anteprima", per giorno e per lingua.

**Sicurezza**
- **Anteprima** (`/frame/invito/<id>`):
  - la vedono solo il proprietario o lo staff verificato, lo decide la RLS;
  - ha una CSP dedicata e si può incorporare solo nel sito.
- **Foto:**
  - il formato si riconosce dal contenuto del file;
  - la ricodifica toglie EXIF e GPS;
  - nello storage le può leggere solo il proprietario.
- **Contenuti salvati:** foto e musica possono essere solo asset del template, foto caricate in quell'invito o brani della libreria. Mai URL esterni.

**Test**
- 30 sui template;
- 52 unitari dell'app;
- 33 sui permessi del database;
- 23 end-to-end (11 nuovi: catalogo, bozza su 3 giorni e 2 lingue, salvataggio, pagine spente, blocchi Essential, date, traduzioni, link, foto senza EXIF, file non validi, anteprima protetta).

## Scelte da confermare

1. **Template in JavaScript, non in React.** Il CLAUDE.md parla di "componente React". Il prototipo era già una funzione pura (contenuti → HTML) più gli effetti nel browser, e l'ho tenuta così. La stessa funzione serve l'anteprima e servirà la pubblicazione statica, e l'invito pubblicato resta leggero, senza React.
2. **Versione modificabile nella bozza.** La coppia sceglie Essential o Complete quando crea la bozza e può cambiarla fino alla pubblicazione (predefinita: Complete).
3. **Inglese solo con Complete.** Così vuole la tabella dei livelli (Essential: 1 lingua).
4. **Separatore dei giorni.** È un'aggiunta al design dell'invito: non era nelle tavole di Madreperla.
5. **Testi d'esempio nella bozza.** La bozza parte dai testi d'esempio del template (luoghi, FAQ, storia), con i nomi della coppia. Nella fase 3 la pubblicazione potrà avvisare se restano testi d'esempio non modificati.

## Rimandato

- Pubblicazione, codice regalo e "Acquista" (fase 3).
- PIN dell'invito (fase 3, insieme al Worker che lo controlla).
- Traduzione proposta con l'AI.
- Pulizia delle foto non più usate nello storage.
