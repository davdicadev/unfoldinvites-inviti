# Fase 7 · Sicurezza, privacy, telefoni economici

## Decisioni (2 dicembre)

| Tema | Decisione |
|---|---|
| Testi legali | Bozza scritta da noi, con i campi del titolare da completare; da far rivedere a un consulente prima del lancio |
| Cookie | Banner con le scelte già ora (accetta, rifiuta, personalizza), anche se oggi ci sono solo cookie tecnici |
| Titolare | Variabili `LEGAL_NAME`, `LEGAL_ADDRESS`, `LEGAL_VAT`, `LEGAL_EMAIL`; in produzione il sito non parte se mancano |
| Bozze mai pubblicate | Avviso via email dopo 11 mesi senza modifiche, cancellazione 30 giorni dopo (12 mesi in tutto) |
| Candidature | Non accettate: cancellate dopo 6 mesi. Accettate: dopo 24 mesi o con l'account della coppia |
| Diritti GDPR | Dall'area clienti: scarica i dati ed elimina l'account |

## Privacy

- **`/privacy` e `/cookie`:**
  - descrivono i trattamenti reali: dati, scopi, basi giuridiche, tempi di conservazione, fornitori, diritti;
  - i punti ancora da decidere sono evidenziati nel testo (ruolo di Unfold per i dati degli ospiti, regioni dei server);
  - il piè di pagina del sito porta alle due pagine e alle "Impostazioni cookie".
- **Banner dei cookie:**
  - arriva già con la pagina quando manca una scelta;
  - "Rifiuta" e la X valgono come rifiuto;
  - la scelta resta 6 mesi nel cookie `unfold_consent`;
  - `hasConsent()` in `lib/consent.ts` è il controllo da usare prima di attivare strumenti di statistica o marketing.
- **Pulizia notturna** (`/api/cron/pulizia`, Vercel Cron alle 3:23, protetta da `CRON_SECRET`):
  - avvisa le bozze ferme da 11 mesi;
  - cancella con le foto quelle avvisate e ancora ferme dopo 30 giorni;
  - cancella le candidature scadute;
  - se l'email di avviso non parte, la bozza non viene cancellata e il tentativo si ripete la notte dopo;
  - aprire la bozza dal wizard la tiene e azzera il conto;
  - nel backoffice la panoramica mostra quante bozze sono in attesa di cancellazione.
- **Il vostro account** (`/area/account`):
  - "Scarica i vostri dati" produce un file JSON con account, bozze, inviti, risposte degli ospiti, recensioni, click e candidature;
  - "Elimina l'account" (bisogna scrivere ELIMINA) manda offline gli inviti e li cancella da R2 con le risposte, cancella foto, video e candidature, poi l'utente;
  - nel registro resta solo "account eliminato", senza dati personali.
- **Chiave di servizio Supabase** (`SUPABASE_SECRET_KEY`): usata solo dalla pulizia notturna, dall'export e dall'eliminazione dell'account, dopo aver controllato chi chiede.

## Sicurezza

- **Turnstile sul modulo RSVP:** il widget è nell'invito pubblicato e il Worker verifica il token con `TURNSTILE_SECRET`. In locale, senza chiavi, la verifica si salta.
- **Database:**
  - le funzioni interne (schema `private`) non sono eseguibili dagli utenti, nemmeno quelle che verranno;
  - `supabase/tests/security.test.sql` fa fallire la CI se:
    - una tabella resta senza RLS;
    - chi non è collegato può scrivere;
    - una funzione security definer non fissa il `search_path`;
    - un bucket diverso dalla musica diventa pubblico.
- **Revisione di sicurezza completa del codice:** tre problemi trovati, verificati uno per uno e corretti, ciascuno con un test che lo riproduce.
  1. **Musica:** pubblicazione e versione offline scaricavano l'indirizzo del brano scritto nei contenuti. Una coppia poteva modificarlo direttamente nel database, fuori dal wizard, e far scaricare al server indirizzi a sua scelta, oppure sostituire un brano condiviso. Ora il brano si ricava solo dall'id della libreria e si scarica dallo storage.
  2. **Area clienti:** lo staff, collaboratori compresi, poteva aprire le risposte degli ospiti di qualsiasi coppia, allergie comprese, ed eliminarle. Ora le pagine dell'area clienti caricano solo gli inviti della coppia collegata; lo staff usa il backoffice.
  3. **Account:** export ed eliminazione cercavano le candidature con un confronto approssimato, per cui un "_" nell'email poteva prendere quelle di altri. Ora il confronto è esatto.
- **Difetti trovati con i test della privacy:** non si poteva eliminare un account che compariva nel registro delle azioni o aveva usato un codice regalo. Ora il registro tiene la voce senza la persona, e il codice resta "usato".

## Telefoni economici

Simulazione di un telefono di fascia bassa: Lighthouse (mobile) e, per l'invito, un processore 6 volte più lento con rete 4G lenta (150 ms, 1,6 Mbit/s).

| Pagina | Prestazioni | Accessibilità | LCP | Peso |
|---|---|---|---|---|
| Invito pubblicato | 98 | 100 | 2,3 s | 264 KB |
| Home | 95 | 100 | 2,8 s | 326 KB |
| Accedi | 97 | 100 | 2,4 s | 324 KB |
| Candidatura | 92 | 100 | 3,1 s | 323 KB |
| Catalogo | 90 (era 87) | 100 | 3,1 s | 861 KB, con le demo |
| Pagina del template | 86 (era 80) | 100 | 3,2 s (era 4,0) | 600 KB, con la demo |

- **Invito, con processore 6 volte più lento:** pronto in circa 2,5 s; apertura della busta a 49-55 fotogrammi al secondo.
- **Wizard:** l'interazione più lenta mentre si scrive risponde in 176 ms (la soglia "buona" è 200 ms).
- **Correzioni:**
  - il banner dei cookie arriva con la pagina invece di comparire dopo;
  - le demo del catalogo partono dopo che la pagina è pronta.
- **Da provare su un telefono vero:** lo scorrimento dell'invito risulta a circa 40 fotogrammi al secondo, ma il browser di prova disegna senza scheda grafica. Togliere grana, ombre o transizioni non cambia il risultato. Prima del lancio va provato su un Android economico reale.

## Variabili nuove

- **Sito:** `SUPABASE_SECRET_KEY`, `CRON_SECRET`, `SITE_URL`, `RESEND_API_KEY`, `LEGAL_*`, `UNFOLD_ENV=production`.
- **Worker:** `TURNSTILE_SECRET`.

`npm run env:local` le genera in locale.

## Test

- **pgTAP:** `privacy.test.sql` (17), `security.test.sql` (6).
- **Worker:** Turnstile (3).
- **Template:** widget anti-bot.
- **E2E:**
  - `privacy.spec.ts`: banner, pagine legali, pulizia notturna, export ed eliminazione dell'account;
  - `security.spec.ts`: i due attacchi riprodotti.
