# CLAUDE.md — Unfold (unfoldinvites.com)

Unfold vende inviti digitali di matrimonio come mini-siti privati che gli ospiti aprono **come una busta vera**.
Due clienti, una sola piattaforma:
- **Scenario 1 · Sposi**: creano e pubblicano il loro invito da soli, dal telefono.
- **Scenario 2 · Wedding planner** (area "Unfold Pro"): creano gli inviti per i loro clienti; gli sposi li approvano.

Titolare: Alchemist Lab di Davide Di Cataldo · contatto ciao@unfoldinvites.com.
La landing con lista d'attesa è già online su https://unfoldinvites.com/. Questo repository costruisce la **piattaforma** (MVP).

> **Dal 31/12/2026 non ci sono più collezioni.** Ogni invito ha un look (luogo, stile, palette, carattere, apertura). Dove questo file parla di collezioni o di template Madreperla, Santorini e Zagara, prevale `docs/inviti/HANDOFF-INVITI.md`, che dice anche quali file spettano alla chat piattaforma e quali alla chat inviti.

## Fonti di verità (in ordine)

1. `docs/PROGETTO.md`: documento di progetto (copia di https://claude.ai/artifact/8mpYTERevDFuQvaQFG1yWy)
2. `docs/design/`: schermate approvate, file HTML aperti nel browser
   - `scenario-1-sposi/`
   - `scenario-2-planner/`
   - `backoffice/`
3. Questo file
4. Demo funzionanti degli inviti (aperture, animazioni): https://davdicadev.github.io/unfoldinvites-inviti/
5. Guide già esistenti: `SVILUPPO-INVITO-VETRINA.md` (come sono fatti gli inviti), `SVILUPPO-LANDING.md` (landing, form Brevo, referral)

Se una decisione non è coperta da queste fonti, **chiedi**: non inventare.

---

## 1. Decisioni di prodotto

- **Solo matrimoni.** Prodotti dell'MVP:
  - Invito di matrimonio, livelli **Essential** e **Complete**
  - **Save the Date**
  - **Save the Date 3D Pop-Up** (ultimo)
  - La proposal per testimoni arriva dopo l'MVP.
- **Collezioni:** Madreperla, Santorini, Zagara. Ogni collezione ha invito, Save the Date e Pop-Up.
- **Lingue:**
  - Interfaccia in italiano; inglese con `?lang=en` e `/en/`.
  - Ogni invito ha l'italiano come lingua principale e l'inglese opzionale, con traduzione proposta in automatico e rivista dagli sposi.
  - Predisposizione per 8 lingue (it, en, es, fr, de, pt, nl, ar con RTL) e 6 valute, non attive.
- **Personalizzazione:** solo contenuti e sezioni. Colori, font e layout del template restano fissi.
- **Più giorni:** fino a 3 giorni di festa (es. welcome party, matrimonio, brunch). Ogni giorno ha il suo programma, le sue sezioni e il suo RSVP; un ospite può essere invitato solo ad alcuni giorni.
- **Modello di pubblicazione:**
  - Crea gratis, pubblica con un **codice regalo** (MVP).
  - Stripe arriva dopo, **nello stesso passo "Pubblica"**: progettalo come un metodo di sblocco intercambiabile.
- **Prezzi:** non mostrati al pubblico durante il lancio, nessuno sconto né prezzo barrato. Confermati il 29/12/2026, pagamento unico: Essential €59, Complete €119 (con Save the Date e Pop-Up inclusi), Save the Date €39, Pop-Up €39. Prezzi e contenuto dei piani stanno solo in `web/src/lib/pricing.ts`; l'importo si calcola sempre sul server.
- **Codici regalo:** di norma Invito Complete, monouso, con scadenza. Origine: lista d'attesa, referral o partner.
- **Referral:** ogni coppia ha un link regalo; la coppia invitata riceve un invito gratuito finché ci sono posti. I posti gratuiti sono limitati e assegnati **a discrezione del titolare**.
- **Link:** `unfoldinvites.com/<slug>`, con lista di slug riservati. "Ripubblica" mantiene il link; un cambio di slug fa redirect dal vecchio. Il cambio busta è gratis per 7 giorni dalla pubblicazione.
- **Durata:** online fino a 12 mesi dopo l'evento. ZIP offline sempre scaricabile; promemoria un mese prima della scadenza. Video MP4 dopo l'MVP.
- **Musica:** solo libreria propria caricata dall'admin. Gli utenti non caricano audio.
- **Assistenza:** assistente AI (anche per scrivere i testi delle sezioni) e passaggio all'email.

### Livelli dell'invito

| Funzione | Essential | Complete |
|---|---|---|
| Busta animata, copertina, countdown | ✓ | ✓ |
| Programma, luoghi (Maps, calendario), dress code, storia, sezione libera | ✓ | ✓ |
| Giorni di festa / lingue | 1 / 1 | fino a 3 / fino a 3 |
| Musica | brani base | tutta la libreria |
| Conferma di presenza semplice (nome, sì o no, numero di persone, data limite) | ✓ | ✓ |
| RSVP per giorno (+1, bambini, esigenze alimentari, note, export, promemoria) | — | ✓ |
| Galleria, lista nozze/IBAN, viaggio e alloggi, FAQ, gratta e scopri, PIN per nucleo | — | ✓ |

---

## 2. Flussi e schermate

### Scenario 1 · Sposi (mobile-first) — `docs/design/scenario-1-sposi/`

1. `D4-Accesso`: email → OTP a 6 cifre (scade in 10 min, rinvio dopo 30 s). Nessuna password.
2. `D4-Inizia`: scelta della busta, nomi, data, luogo, numero di giorni (1–3), lingue → "Crea la bozza, gratis".
3. `D4-Editor`: 6 passi (Giorni · Sezioni · Foto · Musica · Lingue · Link).
   - Le sezioni si gestiscono per giorno, con interruttori e riordino (trascina + frecce).
   - Aiuto AI per i testi; bozza salvata in automatico.
4. `D4-Anteprima`: schermo intero, filigrana "Anteprima · Unfold", selettore IT/EN, "Invia a me".
5. `D4-Pubblica`:
   - "Ho un codice regalo": validazione immediata.
   - "Non ce l'ho": iscrizione alla lista d'attesa; la bozza resta salvata.
6. `D4-Pubblicato`: link, WhatsApp, email, QR, PIN; blocco referral "Regalate un invito"; proposta Save the Date e Pop-Up.
7. `D4-Dashboard`: area sposi con le sezioni Home, Ospiti, Inviti, Aiuto.
   - Aperture e risposte; modifica e ripubblica; cambio busta.
   - PIN; download offline; richiesta di parere e referral.
8. `D4-RSVP`: risposte per giorno, totali (vegetariani, bambini, note cucina), ricerca, "Ricorda", export per il catering.
9. `D4-Desktop-Editor`: passi a sinistra, campi al centro, anteprima dal vivo a destra.

### Scenario 2 · Wedding planner — `docs/design/scenario-2-planner/`

1. `WP-Benvenuto`: profilo studio (nome, email, zona, matrimoni all'anno), logo, firma "Curato da …". Lo stato resta `pending` finché l'admin non lo approva come partner.
2. `WP-Studio` (desktop): contatori, filtri e una scheda per coppia (Bozza / Dagli sposi / Online / Concluso), più gli inviti partner rimasti.
3. `WP-Nuovo`: dati della coppia ed email degli sposi, busta, marchio sì/no.
   - Modalità "Lo preparo io" (gli sposi rivedono) o "Lo prepariamo insieme" (gli sposi modificano).
   - Risposte a planner e sposi, oppure solo al planner.
   - Poi si apre **lo stesso editor** dello scenario 1.
4. `WP-Matrimonio`: avanzamento (preparato → inviato → approvazione → online), commenti degli sposi da segnare "Sistemato", accessi, ospiti per nucleo (persone, tavolo, PIN), import Excel, export.
5. `WP-Approva`: gli sposi aprono un **link magico senza account** (monouso, con scadenza), vedono l'invito come gli ospiti, commentano un punto o approvano. Dopo l'approvazione il planner pubblica.
6. `WP-Mobile`: "Oggi" (cose da fare), prossimi matrimoni, ultime risposte, codice partner, pulsante +.

Regole del planner:
- Un invito partner si scala solo quando l'invito va online.
- I collaboratori dello studio hanno ruoli: `editor` o `viewer`.
- Il codice partner (es. `ATELIERLAGO`) conta le coppie iscritte; gli inviti partner li attiva l'admin secondo l'accordo, senza premi automatici.

### Backoffice `/admin` — `docs/design/backoffice/`

`D4-Admin` mostra la panoramica di lancio:
- KPI;
- iscritti per settimana;
- sorgenti (`?ref=`);
- coda per data del matrimonio con "Invia codice" e "Assegna N posti".

Il backoffice comprende anche:
- lista d'attesa e referral;
- codici regalo (genera, revoca, CSV);
- richieste dei planner e crediti partner;
- inviti (anteprima, ripubblica; **mai** le risposte degli ospiti);
- pareri (con verifica del consenso);
- template e musica;
- funnel dell'editor.

Le schermate della Direzione 3 (Admin-Codici, Candidature, Inviti, Template-Musica, Recensioni) sono la base funzionale, da rifare nello stile D4.

---

## 3. Architettura

| Parte | Servizio | Note |
|---|---|---|
| Landing | già online | Non riscriverla. La piattaforma vive su `/app` (sposi), `/pro` (planner), `/admin`; condivide header, footer e token |
| Piattaforma | Next.js (App Router, TypeScript) su Vercel | i18n con next-intl |
| DB, auth, storage | Supabase | Postgres + RLS, Auth OTP via email, Storage per le foto |
| Inviti pubblicati | Cloudflare R2 + Worker/Pages | HTML statico generato alla pubblicazione, servito su `/<slug>`, `noindex` |
| RSVP | Cloudflare Workers + D1 | **Indipendente**: deve funzionare anche con Vercel e Supabase spenti |
| Lista d'attesa | Brevo + Worker esistente (doppio opt-in, Turnstile) | Sincronizzare gli iscritti verso Supabase (`waitlist_entries`) |
| Routing | Cloudflare davanti a tutto il dominio | `/<slug>` → inviti; `/app`, `/pro`, `/admin`, `/api` → Vercel; il resto → landing |
| Email | Resend o Brevo transazionale (da decidere) | OTP, conferme, notifiche RSVP, approvazioni, promemoria |
| Automazioni | n8n sul VPS (fuori da questo repo) | Pareri, video MP4, report |
| Pagamenti | Stripe dopo l'MVP | Metodo di sblocco alternativo al codice regalo |

### Template guidati da schema

Ogni template è un componente React con uno **schema JSON** che descrive campi, sezioni supportate, giorni, lingue e vincoli. Editor, validazione, anteprima, pubblicazione statica e ZIP offline si generano dallo schema. **Aggiungere un template non deve richiedere modifiche all'editor.** Si parte da Madreperla, portando le aperture dalle demo su GitHub.

> **Decisione (19/12/2026):** i template non sono componenti React. Si riusa così com'è il codice delle demo approvate, in `packages/templates` (schema JSON + HTML generato come testo + JavaScript semplice per busta ed effetti). In React c'è solo l'editor. Così l'invito resta identico alle demo e l'HTML statico è già quello da pubblicare su R2. Dettagli in `packages/templates/README.md`.

### Modello dati iniziale

- `profiles` (role: couple | planner | collaborator | admin)
- `studios` (nome, logo, firma, zona, status: pending | partner | suspended, partner_credits, partner_code) e `studio_members` (role: owner | editor | viewer)
- `invitations`:
  - riferimenti: owner_id, studio_id facoltativo, product, tier, template_id
  - indirizzo e stato: slug, status (draft | in_review | published | archived), pin
  - contenuti: days jsonb, content jsonb, languages
  - date: event_date, published_at, expires_at
- `invitation_access` (sposi collegati a un invito del planner: mode review | edit, token monouso hashato, expires_at)
- `review_comments` (section_ref, testo, autore, status open | resolved) e `approvals`
- `guests` (nucleo, persone, giorni invitati, tavolo, PIN hashato)
- `templates`, `music_tracks`
- `gift_codes` (code, product, tier, expires_at, source: waitlist | referral | partner, used_by, used_at)
- `waitlist_entries`, `referrals` (referrer, referred, codice, stato)
- `reviews` (testo o video, consenso, stato), `funnel_events`, `audit_log`
- D1 `rsvp_responses` (invitation_id, guest_id, giorno, presenza, accompagnatori, bambini, esigenze alimentari, note, lingua, created_at)

---

## 4. Design (stile della landing, non del vecchio canvas brand)

Riferimento visivo: le schermate in `docs/design/` e la landing online.

- **Colori:**
  - Accento verde salvia `#4F6B5A`, hover `#3E5547`.
  - Verdi scuri `#2F4237` (area planner, blocco referral) e `#26362D` (anteprima, admin).
  - Avorio `#FAF7F2`, crema `#F3EEE7`, bordi `#EDE8E1`, bordi dei campi `#D8D0C5`.
  - Champagne `#E7DCC6`, verde chiaro `#E4EBE6` (stati positivi).
  - Testo `#2A2622` / `#4A443E` / `#7A7068`; cornice del telefono `#1E2A23`.
- **Font:**
  - Titoli **Playfair Display** 400, con la parola emotiva in corsivo.
  - Testi **Montserrat** 400/500/600.
  - Etichette maiuscole da 10 px con spaziatura 0,18 em.
- **Forme:** bottoni, campi, tab e chip a **pillola** (`border-radius: 999px`); card con raggio 18–28 px; header di pagina su fascia verde piena con angoli inferiori arrotondati.
- **Logo:** busta con lembo champagne o salvia, wordmark "Unfold" con la sola iniziale maiuscola; badge "PRO" champagne per l'area planner.
- **Accessibilità:** touch target ≥ 44 px, testo nei campi ≥ 16 px, contrasto AA, ruoli ARIA su tab, switch e radio.
- **Niente emoji nell'interfaccia.** Le icone sono SVG a linea.
- **Tono:** caldo, frasi brevi, si danno del "voi" agli sposi.
- **Microcopy chiave** (dalle schermate): "Crea la bozza, gratis", "Mi piace, pubblica", "La busta è partita", "Regalate un invito", "È perfetto, approviamo", "Curato da".

---

## 5. Sicurezza (requisito di ogni fase)

- RLS su **ogni** tabella. Gli sposi vedono solo i loro inviti; un planner solo quelli del suo studio; l'admin non vede le risposte degli ospiti.
- OTP con sessioni brevi e rate limiting su invio e verifica.
- Link di approvazione e PIN salvati solo come hash, monouso o con scadenza.
- Admin con 2FA obbligatoria (passkey o TOTP) e audit log.
- Cloudflare WAF; Turnstile su OTP, lista d'attesa, approvazioni e RSVP; rate limiting sul Worker RSVP.
- CSP rigorosa, HSTS, X-Content-Type-Options, Referrer-Policy.
- Upload: whitelist dei tipi, limiti di dimensione, ricodifica delle immagini, rimozione EXIF/GPS. L'import Excel degli ospiti va validato e sanificato.
- GDPR:
  - Le esigenze alimentari sono dati sanitari: minimizzate e cancellate dopo l'evento.
  - Per il planner: solo totali per il catering, salvo decisione diversa (domanda aperta).
- Inviti `noindex`, PIN opzionale, slug riservati.
- Revisione di sicurezza completa prima del lancio; penetration test prima di Stripe.

---

## 6. Ambienti

- **Locale:** Supabase CLI, seed con sposi, planner, studio, ospiti e risposte finti.
- **Staging:**
  - Anteprima Vercel per ogni PR.
  - Supabase, R2, D1 e lista Brevo separati.
  - Sottodominio protetto da password; email intercettate.
- **Produzione:** solo dopo il collaudo in staging.
- Segreti per ambiente, mai nel repo; mai dati reali in staging.
- CI: lint, typecheck, test, `npm audit`, scansione del codice; Dependabot attivo.

---

## 7. Fasi (in ordine, fermati per una revisione alla fine di ognuna)

0. **Fondamenta:**
   - repo, ambienti, CI;
   - auth OTP, ruoli, RLS, i18n;
   - design token e componenti base (bottone pillola, campo, OTP, tab, switch, card, stepper, bottom nav, toast).
1. **Template ed editor:**
   - sistema a schema e template Madreperla;
   - "Si comincia" ed editor a 5 passi (le foto stanno nelle sezioni);
   - più giorni, IT/EN con traduzione proposta;
   - anteprima con filigrana; editor desktop.
2. **Pubblicazione e RSVP:**
   - HTML statico su R2 e routing `/<slug>`;
   - slug riservati, redirect, PIN;
   - Worker + D1 per l'RSVP per giorno; ZIP offline.
3. **Area sposi e lancio:**
   - codici regalo e sincronizzazione della lista d'attesa;
   - referral, pagina Pubblicato, area sposi;
   - risposte, export, promemoria.
4. **Backoffice:** panoramica di lancio, coda e codici, inviti, pareri, template e musica, funnel.
5. **Collezioni e hardening:**
   - Santorini e Zagara, 3 Save the Date;
   - revisione di sicurezza, test su telefoni economici;
   - privacy e cookie.
6. **Unfold Pro:**
   - studio e approvazione partner;
   - nuovo invito per una coppia, link di approvazione e commenti;
   - scheda matrimonio, ospiti con import, codice partner;
   - vista mobile.
7. **Pop-Up 3D:** 3 Save the Date 3D Pop-Up. Se serve tempo, slitta dopo il lancio.

L'obiettivo è avere le fasi 0–5 online tra fine gennaio e il 7 febbraio 2027. Le fasi 6 e 7 possono seguire senza bloccare il lancio.

**Fuori dall'MVP:** Stripe, valute, lingue diverse da IT/EN, proposal per testimoni, video MP4, prezzi per i planner.

---

## 8. Modo di lavorare

- Una fase alla volta, nell'ordine sopra. Alla fine di ogni fase: riepilogo, cosa provare in staging, domande.
- Prima di costruire una schermata, apri il suo file in `docs/design/` e rispettane struttura, testi e stati. Se qualcosa non torna, chiedi.
- Test per i flussi chiave: login OTP, editor, pubblicazione, codice regalo, referral, RSVP per giorno, approvazione degli sposi, permessi del planner (RLS).
- Commit piccoli e descrittivi; niente push su `main` senza passare dallo staging.
- Domande aperte da non risolvere da solo:
  - prezzo per i planner;
  - numero di inviti partner per studio;
  - visibilità delle esigenze alimentari al planner;
  - soglia del contatore pubblico;
  - fornitore delle email.
