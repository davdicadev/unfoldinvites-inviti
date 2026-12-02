# Fase 6 · Backoffice

## Decisioni (1° dicembre)

| Tema | Decisione |
|---|---|
| Collaboratore | Assistenza: vede tutto il backoffice tranne i prezzi; valuta candidature e recensioni. Non crea codici e non cambia prezzi, template e musica |
| Candidature | Modulo sul sito con nomi ed email (il resto facoltativo). L'approvazione manda due codici: invito e Save the Date |
| Recensioni | Dall'area clienti: testo, stelle, video facoltativo (60 s, 100 MB). Lo staff approva e sceglie quelle "in home" |
| Inviti | Dettagli e anteprima; l'admin può ritirare un invito e rimetterlo online. Nessuna modifica ai contenuti |

## Le pagine

Il backoffice ha una barra laterale scura, come nel design "Direzione 3"; su telefono la barra è in alto e scorre.

- **Panoramica:** i numeri principali (pubblicati, bozze attive, click su "Acquista", codici usati), con il periodo 7 giorni, 30 giorni o tutto.
  - Mostra anche il percorso del wizard, i click per prodotto e busta, e le attività delle ultime 24 ore prese dal registro.
- **Codici regalo:** filtri (tutti, liberi, usati), ricerca, l'invito per cui è stato usato ogni codice ed export CSV.
- **Candidature:** elenco con filtri e ricerca, e il dettaglio della coppia.
  - "Approva e invia i codici" crea i due codici e manda l'email. Se l'email non parte, i codici restano e si può reinviare.
  - "Rifiuta" chiude la candidatura.
- **Inviti:** numeri principali, ricerca per coppia o link, filtri (compresi i ritirati).
  - Il dettaglio mostra le informazioni, l'anteprima con filigrana e, per l'admin, "Ritira l'invito" con il motivo.
- **Template e musica:**
  - template: visibilità nel catalogo e ordine;
  - libreria: versione minima e brano attivo;
  - caricamento di un MP3 (max 20 MB, dal browser direttamente allo storage);
  - il collaboratore vede tutto in sola lettura.
- **Recensioni:** schede In attesa, Pubblicate e Nascoste, con video, stelle, "Pubblica", "Nascondi" e "Metti in home".
- **Prezzi:** come prima, solo per l'admin.

Sul sito:
- **`/candidatura`** è il modulo di candidatura, con il controllo anti-bot.
- **La home** ha l'invito a candidarsi e le recensioni scelte dallo staff.
- **Nell'area clienti**, per ogni invito pubblicato, c'è "Recensione".

## Come funziona

- **Database** (`20261202090000_backoffice.sql`):
  - `submit_application`:
    - funziona anche senza account;
    - accetta al massimo 60 candidature all'ora in tutto e una sola aperta per email;
    - a un'email già candidata risponde comunque "ok", per non rivelarlo.
  - `approve_application` e `reject_application` sono riservate allo staff e finiscono nel registro. Lo stato delle candidature non si cambia a mano.
  - **Recensioni:**
    - una per invito pubblicato;
    - il video sta nella cartella della coppia (bucket privato `review-videos`);
    - i video delle recensioni approvate sono leggibili da tutti;
    - "in home" solo se approvata.
  - `admin_set_invitation_suspended` è riservata all'admin. Un invito ritirato non si ripubblica finché non torna online.
  - **Statistiche:**
    - `funnel_counters` (contatori giornalieri anonimi) e `invitation_steps` (primo arrivo di una bozza a ogni passo);
    - `admin_funnel` è riservata allo staff;
    - la pubblicazione si registra da sola.
  - Le modifiche a template e musica finiscono nel registro. Lo staff legge il registro.
  - Gli slug riservati ora sono anche in una migrazione, quindi arrivano anche in produzione.
- **Worker:** `/_internal/suspend` segna l'invito come ritirato.
  - Il link mostra "Questo invito non è disponibile" (410).
  - Foto e risposte restano salvate ma non sono raggiungibili.
- **Email** (`lib/email.ts`): Resend se c'è `RESEND_API_KEY`; in locale Mailpit; in produzione senza chiave dà errore, mai un invio finto.
- **CSP:** aggiunto `media-src` (video da Supabase, file scelti dall'utente). Gli stili in linea non sono ammessi: niente `style={...}` nelle pagine.

## Correzioni trovate durante i test

I moduli con errore si svuotavano: login, nuova bozza e candidatura. Ora ripropongono i valori scritti.

## Test

- **Database:** `supabase/tests/backoffice.test.sql`, 27 test.
- **Worker:** invito ritirato (2 test).
- **Unitari:** email (Resend, Mailpit, produzione senza chiave, nomi con HTML), registro, CSV, ricerca.
- **E2E:** `tests/e2e/backoffice.spec.ts`:
  - candidatura → approvazione della collaboratrice → email con i codici, e i limiti del ruolo;
  - recensione con video → pubblicata → in home;
  - ritiro e ripristino di un invito;
  - panoramica;
  - template nascosto e brano caricato;
  - export dei codici.

## Rimandato

- **Email vere:** serve un account Resend e il dominio verificato.
- **Turnstile** sul modulo di candidatura in produzione: serve la chiave Cloudflare (fase 7).
- **Durata del video:** si controlla nel browser. Il server controlla solo tipo e dimensione.
- **Lista degli slug riservati** modificabile dal backoffice, e traduzioni dei template.
