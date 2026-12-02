# CLAUDE.md — Unfold (unfoldinvites.com)

Unfold: inviti digitali di matrimonio venduti come mini-siti privati, che gli sposi personalizzano da soli con un wizard. Niente designer, consegna istantanea.
Promessa del brand: **l'emozione**, cioè un invito che gli ospiti aprono come una busta vera.

Documenti di riferimento (sono la fonte di verità: in caso di dubbio prevalgono loro):
- Documento di progetto: https://claude.ai/artifact/8mpYTERevDFuQvaQFG1yWy
- Brand e design system (canvas): https://claude.ai/artifact/Q1YbZv8k6bUNDoiWhMn6oy

---

## 1. Decisioni di prodotto

- **Solo matrimoni.** Prodotti:
  1. Invito di matrimonio, a due livelli: **Essential** (~€59) e **Complete** (~€119)
  2. Save the Date (~€39, scontato con Complete)
  3. Save the Date 3D Pop-Up (~€59)
  4. Proposal per testimoni e damigelle (~€29), **dopo l'MVP**
- **Mercato di partenza:** Italia, interfaccia in italiano. Il sito è predisposto per 8 lingue (it, en, es, fr, de, pt, nl, ar con RTL) e 6 valute (EUR, USD, GBP, AUD, CHF, AED), da attivare in seguito.
- **Personalizzazione:** solo contenuti e sezioni. Il cliente modifica testi, data, luoghi, foto e musica, e aggiunge, toglie o riordina le sezioni. Colori, font e layout del template restano **fissi**.
- **Modello:** crea gratis, paga per pubblicare. L'anteprima completa è visibile con la filigrana "Preview".
- **Prezzi e sconti:** li gestisce l'admin nel backoffice (`/admin/prezzi`): prezzo di listino e, se serve, prezzo scontato con etichetta e date facoltative. Con uno sconto attivo il sito mostra il listino barrato, il prezzo scontato e la scadenza.
- **MVP senza pagamenti:** la pubblicazione avviene con un **codice regalo** monouso, generato dall'admin nel backoffice. Un codice pubblica sia Essential sia Complete (vale la versione scelta nella bozza) ed è legato al prodotto. Il prezzo pieno resta visibile, e il pulsante "Acquista" porta a una lista d'attesa e registra il click come metrica.
- **Link:** `unfoldinvites.com/<slug>`, con lo slug scelto dal cliente. Esiste una lista di slug riservati.
- **Modifiche:** illimitate fino all'evento. "Ripubblica" aggiorna la pagina mantenendo lo stesso link; se cambia lo slug, il vecchio link fa redirect al nuovo finché l'invito è online e nessun altro può prenderlo. Dopo la pubblicazione il link si può cambiare **al massimo 5 volte**. Il cambio template è gratis nei primi 7 giorni dopo la pubblicazione.
- **Pubblicazione con testi d'esempio:** se restano testi o foto d'esempio, la coppia vede l'elenco delle pagine da sistemare e può "Pubblicare comunque".
- **Durata:** l'invito resta completo fino a 12 mesi dopo l'ultimo giorno di festa, il Save the Date fino al giorno delle nozze. Poi sono sostituiti da una **pagina di chiusura** (versione ricordo), che resta online senza scadenza, nello stile del template (nomi, data, "Grazie per aver festeggiato con noi") e foto, luoghi e IBAN vengono cancellati. La versione offline (ZIP che si apre nel browser) è sempre scaricabile. Un mese prima della scadenza parte un'email di promemoria.
- **Più giorni e più lingue:** un invito può durare da 1 a 3 giorni (uno è il grande giorno). Con Complete fino a 3 lingue: gli ospiti scelgono la lingua dall'invito. Le traduzioni le scrivono gli sposi (proposta automatica con l'AI più avanti).
- **Save the Date:** prodotto a parte, con un suo codice regalo e un suo link, indipendente da quello dell'invito (i due link restano separati). Un giorno solo (la data delle nozze), fino a 3 lingue, tutta la libreria musicale, niente RSVP. In `/admin/prezzi` l'admin può impostare un "prezzo con Complete", mostrato alle coppie che hanno pubblicato un invito Complete.
- **RSVP (Complete):** con più giorni gli ospiti rispondono giorno per giorno. Le risposte arrivate dopo la scadenza sono accettate e segnate "in ritardo". Le allergie richiedono il consenso esplicito dell'ospite. I dati degli ospiti si cancellano 90 giorni dopo l'ultimo giorno di festa. L'ospite può modificare la propria risposta dallo stesso dispositivo.
- **Save the Date 3D Pop-Up:** stesse regole del Save the Date (codice e link suoi, completo fino alle nozze e poi ricordo, fino a 3 lingue, tutta la libreria, niente RSVP, "prezzo con Complete" facoltativo). Template provvisorio "Madreperla · 3D Pop-Up" (biglietto la cui copertina si abbatte e i cui strati si alzano); i Pop-Up definitivi arrivano dagli storyboard di Claude Design.
- **Candidature (MVP):** modulo `/candidatura` sul sito: nomi ed email obbligatori; data, luogo, ospiti, busta preferita e messaggio facoltativi; consenso al trattamento. Lo staff approva dal backoffice e la coppia riceve per email due codici: invito (vale anche per il Complete) e Save the Date.
- **Recensioni:** dopo la pubblicazione la coppia la lascia dall'area clienti: testo, stelle e un video facoltativo (max 60 secondi, 100 MB). Lo staff la approva e sceglie quali mostrare nella home.
- **Backoffice, ruoli:** l'admin fa tutto. Il collaboratore fa assistenza: vede panoramica, inviti, candidature, codici e catalogo; valuta candidature e recensioni; non crea codici, non cambia prezzi, template e musica. Sugli inviti lo staff vede dettagli e anteprima; solo l'admin può ritirare un invito (offline subito) e rimetterlo online. Lo staff non modifica i contenuti delle coppie.
- **Statistiche:** percorso del wizard (contatori anonimi per catalogo, email e codice; poi le bozze arrivate a ogni passo) e click su "Acquista".
- **Privacy (bozza da far rivedere a un consulente):** `/privacy` e `/cookie` descrivono i trattamenti reali; il titolare viene dalle variabili `LEGAL_*` e con `UNFOLD_ENV=production` il sito non parte se mancano. Banner cookie con le scelte (accetta, rifiuta, personalizza; la chiusura vale come rifiuto), pronto per strumenti futuri: oggi solo cookie tecnici.
- **Conservazione:** bozze mai pubblicate avvisate via email dopo 11 mesi senza modifiche e cancellate 30 giorni dopo (mai senza avviso partito; aprirle le tiene). Candidature non accettate cancellate dopo 6 mesi, accettate dopo 24 mesi o con l'account. Pulizia notturna da Vercel Cron (`/api/cron/pulizia`).
- **Diritti GDPR:** dall'area clienti ("Il vostro account") la coppia scarica i suoi dati ed elimina l'account; gli inviti pubblicati vanno offline e tutto viene cancellato.
- **Musica:** solo una libreria di brani propri, caricati dall'admin. **Gli utenti non possono caricare audio.**
- **Assistenza:** assistente AI nel sito, con passaggio all'email per i casi che non risolve.

### Livelli dell'invito

| Funzione | Essential | Complete |
|---|---|---|
| Busta animata + copertina, countdown | ✓ | ✓ |
| Cerimonia e ricevimento (Apri in Maps, Aggiungi al calendario) | ✓ | ✓ |
| Programma, dress code, la nostra storia, sezione libera | ✓ | ✓ |
| Musica | 1 brano base | tutta la libreria |
| Lingue per invito | 1 | fino a 3 |
| RSVP con portale (+1, allergie, note, export, notifiche) | — | ✓ |
| Galleria foto, regali/IBAN, viaggio e alloggi, welcome party, FAQ | — | ✓ |
| Gratta e scopri | — | ✓ |

---

## 2. Flusso cliente (mobile-first)

1. Catalogo → scelta del template (anteprima demo)
2. Email → codice OTP a 6 cifre → bozza salvata (nessuna password)
3. Wizard a step: Dati → Sezioni → Foto → Musica → Lingue → Link. L'anteprima è sempre raggiungibile.
4. Anteprima a schermo intero con filigrana
5. Pubblica: codice regalo (MVP) oppure "Acquista" (lista d'attesa)
6. Conferma: link, QR code, condivisione WhatsApp, email
7. Area cliente: i miei inviti, stato, risposte RSVP, export, download offline, modifica e ripubblica

---

## 3. Architettura

| Parte | Servizio | Note |
|---|---|---|
| Sito, wizard, area cliente, /admin | Next.js (App Router, TypeScript) su Vercel | i18n con next-intl |
| DB, auth, storage foto | Supabase | Postgres + RLS, Auth OTP via email, Storage |
| Inviti pubblicati | Cloudflare R2 (+ Pages/Worker per servirli) | HTML statico generato alla pubblicazione |
| RSVP | Cloudflare Workers + D1 | **Indipendente dalla piattaforma**: deve funzionare anche se Vercel e Supabase sono spenti |
| DNS, SSL, WAF, routing | Cloudflare davanti a tutto il dominio | `/<slug>` → inviti; il resto → Vercel |
| Email | Resend (o equivalente) | OTP, conferme, notifiche RSVP, promemoria |
| Automazioni | n8n sul VPS esistente | Richiesta recensioni, report (fuori da questo repo) |
| Pagamenti | Stripe, **solo dopo l'MVP** | Progettare il codice in modo che si possa aggiungere senza riscrivere il flusso |

**Principio chiave: template guidati da schema.** Ogni template è un componente React accompagnato da uno **schema JSON** che descrive campi, sezioni supportate e vincoli. Il wizard, la validazione, l'anteprima e la pubblicazione statica si generano dallo schema. Aggiungere un template **non deve richiedere modifiche al wizard**.

**Pubblicazione:** il componente viene renderizzato in HTML/CSS/JS statico (asset con hash), caricato su R2 sotto lo slug e servito con `noindex`. Il modulo RSVP nella pagina chiama il Worker. Contestualmente si genera anche lo ZIP offline.

### Modello dati iniziale (da affinare)

- `profiles` (utente, ruolo: customer | collaborator | admin)
- `invitations` (owner, product, tier, template_id, slug, status: draft | published | archived, event_date, content jsonb, languages, published_at, expires_at)
- `templates` (id, product, schema_version, visibilità, ordine)
- `gift_codes` (code, product, tier, expires_at, used_by, used_at)
- `applications` (candidature MVP delle coppie)
- `music_tracks` (titolo, mood, file, durata)
- `reviews` (testo o video, stato di approvazione)
- `waitlist_events` (click su "Acquista": prodotto, tier, template)
- `audit_log` (azioni admin)
- D1 (Cloudflare): `rsvp_responses` (invitation_id, nome, presenza, +1, allergie, note, created_at)

---

## 4. Ambienti

- **Locale:** Supabase CLI in locale, dati finti generati da uno script di seed.
- **Staging:** anteprima Vercel per ogni branch/PR, progetto Supabase separato, bucket R2 e database D1 separati, protetto da password su sottodominio. Email intercettate (mai inviate a persone reali).
- **Produzione:** si aggiorna solo dopo il collaudo in staging.
- Segreti diversi per ambiente, mai nel repository. Mai dati reali in staging.
- CI: lint, typecheck, test, `npm audit`, scansione del codice. Dependabot attivo.

---

## 5. Sicurezza (requisito, non opzione)

- RLS su **ogni** tabella; ogni cliente vede solo i suoi dati.
- Clienti: login con OTP via email, sessioni brevi, rate limiting sull'invio e sulla verifica del codice.
- Admin e collaboratori: **2FA obbligatoria** (passkey o TOTP), permessi minimi per ruolo, audit log.
- Cloudflare WAF + Turnstile su OTP, candidature e RSVP; rate limiting sul Worker RSVP.
- Header di sicurezza: CSP rigorosa, HSTS, X-Content-Type-Options, Referrer-Policy.
- Upload: whitelist dei tipi, limiti di dimensione, ricodifica delle immagini e rimozione dei metadati EXIF/GPS.
- Inviti `noindex`, con PIN opzionale.
- GDPR: allergie trattate come dati sanitari, dati degli ospiti minimizzati e cancellati dopo l'evento. Privacy policy e cookie banner prima dell'MVP.
- Revisione di sicurezza completa prima del lancio dell'MVP; penetration test prima di attivare Stripe.

---

## 6. Design

Direzione approvata: **Direzione 3 · dai riferimenti** (canvas della piattaforma, pagina "Direzione 3"): https://claude.ai/artifact/H9PgHS1A6cRDA5LBJ9Mxu2

- Sito **elegante, classico e neutro**: fa da cornice ai template, senza competere con loro.
- Colori: fondo **avorio `#FBF8F2`**, superfici `#FFFFFF` e `#FFFDF9`, testo `#1F2A22`, testo secondario `#55554F`, maiuscoletto `#5E6B5F`, linee `#E2D9C9`, pannelli salvia chiaro `#E9EDE6`, accento **verde salvia `#4F6B5A`** (hover `#3E5547`) solo per azioni e dettagli, barre scure `#1F2A22`.
- Font: titoli **Cormorant Garamond** (300–600, anche corsivo), testi **Inter** (400/500/600), etichette in maiuscoletto spaziato; per l'arabo Amiri (titoli) e Noto Sans Arabic (testi).
- Logo: simbolo della **busta che si apre**, a linea sottile con il lembo in verde salvia, e logotipo **Unfold** con la sola iniziale maiuscola (Cormorant Garamond 500).
- Forme: riquadri con il bordo superiore **smerlato**, card con raggi 10–18 px, **bottoni a pillola**, barre di navigazione scure arrotondate in basso su mobile.
- Touch target ≥ 44 px, testo ≥ 16 px su mobile (anche nei campi), contrasto AA.
- I design token sono in `apps/web/src/styles/globals.css`.

---

## 7. Scope MVP (in ordine)

1. Fondamenta: repo, ambienti, CI, auth OTP, ruoli, RLS, i18n (contenuti IT)
2. Sistema di template a schema + wizard + anteprima con filigrana
3. Pubblicazione statica su R2 + routing Cloudflare + slug riservati + redirect
4. RSVP su Workers + D1 + dashboard RSVP nell'area cliente + export
5. 3 template di invito di matrimonio + 3 Save the Date. I design arrivano da Claude Design, seguendo la checklist https://claude.ai/artifact/RQWoo1gMSjz5sNQH9bCfy9; il prodotto Save the Date è pronto con un template provvisorio (Madreperla · Save the Date)
6. Backoffice /admin: codici regalo, candidature, inviti, template, musica, recensioni, statistiche (funnel del wizard, click su "Acquista")
7. Hardening di sicurezza, test su telefoni economici, privacy
8. 3 Save the Date 3D Pop-Up (ultimo: se serve più tempo, slitta dopo il lancio). Il prodotto è pronto con un template provvisorio (Madreperla · 3D Pop-Up); i design arrivano da Claude Design con lo storyboard dell'apertura

**Fuori dall'MVP:** Stripe, valute, lingue diverse dall'italiano attive al pubblico, proposal per testimoni e damigelle, video MP4 ricordo, funzioni B2B per wedding planner.

---

## 8. Modo di lavorare

- Lavora **per fasi**, nell'ordine dello scope MVP. Alla fine di ogni fase fermati per una revisione.
- Scrivi test per i flussi chiave: login OTP, wizard, pubblicazione, RSVP, uso dei codici regalo.
- Commit piccoli e descrittivi; niente push su `main` senza passare dallo staging.
- Se una decisione di prodotto non è coperta qui o nel documento di progetto, **chiedi** invece di inventare.
