> Copia del documento di progetto: https://claude.ai/artifact/8mpYTERevDFuQvaQFG1yWy (rev. 50, 19/12/2026). In caso di contrasto vale l'originale.

# Unfold — Documento di progetto

2026-12-19 · Davide Di Cataldo

## Sintesi

Unfold vende inviti digitali di matrimonio come mini-siti privati che si aprono come una busta vera. Gli sposi li creano da soli dal telefono; i wedding planner li creano per i loro clienti. La landing con lista d’attesa è online su unfoldinvites.com; la piattaforma (MVP) va sviluppata con Claude Code per il lancio tra fine gennaio e febbraio 2027.

| Tema | Decisione |
|---|---|
| Brand e dominio | Unfold — Wedding Invitations, unfoldinvites.com (attivo) |
| Titolare | Alchemist Lab di Davide Di Cataldo; contatto ciao@unfoldinvites.com |
| Mercato | Italia, in italiano; inglese con `?lang=en` e `/en/`; piattaforma predisposta per 8 lingue e 6 valute |
| Clienti | Scenario 1: sposi in autonomia. Scenario 2: wedding planner per i loro clienti (area Unfold Pro) |
| Promessa | L’emozione: un invito che gli ospiti aprono come una busta vera |
| Prodotti | Invito di matrimonio (Essential / Complete), Save the Date, Save the Date 3D Pop-Up; proposal dopo l’MVP |
| Personalizzazione | Solo contenuti e sezioni; il design del template resta fisso |
| Modello | Crea gratis, pubblica con codice regalo nell’MVP; pagamento Stripe dopo |
| Prezzi | Nascosti durante il lancio; nessuno sconto mostrato |
| Lancio | Lista d’attesa con invito gratuito, posti limitati assegnati a discrezione del titolare; referral = invito gratuito anche all’amico |
| Durata | Online fino a 12 mesi dopo l’evento; ZIP offline e video MP4 ricordo |
| Link | unfoldinvites.com/<slug> |
| Assistenza | Assistente AI + email |
| Sicurezza | OTP via email per sposi e planner; 2FA obbligatoria per admin |
| Tempo | ~10 ore a settimana |

## Due scenari d’uso

La stessa piattaforma serve due clienti con lo stesso editor e gli stessi template; cambiano l’area di gestione e chi approva.

|  | Scenario 1 · Sposi | Scenario 2 · Wedding planner |
|---|---|---|
| Chi crea | Gli sposi, da soli | Il planner, per ogni coppia cliente |
| Accesso | Email + OTP, nessuna password | Email + OTP, profilo studio (Unfold Pro) |
| Area | Area sposi: invito, risposte, condivisione | Studio: tutti i matrimoni, calendario, marchio, collaboratori, codice partner |
| Approvazione | Nessuna: pubblicano loro | Gli sposi ricevono un link senza account, commentano o approvano |
| Marchio | Piccola firma “creato con Unfold” | Logo del planner sulla busta e firma “Curato da <studio>” |
| Risposte ospiti | Agli sposi | Al planner e agli sposi, oppure solo al planner |
| Pubblicazione nell’MVP | Codice regalo dalla lista d’attesa | Inviti partner assegnati allo studio (es. 10), scalati alla pubblicazione |
| Crescita | Link regalo per un’altra coppia | Codice partner: ogni coppia iscritta col codice dà un invito in più allo studio |

Nell’MVP lo scenario 2 è riservato ai partner di lancio approvati dall’admin; il modello di prezzo per i planner (per invito o abbonamento) è una domanda aperta.

## Prodotti e livelli

Tre prodotti nell’MVP, tutti per il matrimonio, con le stesse collezioni: Madreperla, Santorini, Zagara. I prezzi sono indicativi, non visibili al pubblico durante il lancio e da confermare prima di Stripe.

| Prodotto | Prezzo indicativo | Nell’MVP |
|---|---|---|
| Invito di matrimonio — Essential | ~€59 | Sì |
| Invito di matrimonio — Complete | ~€119 | Sì (è il livello dei codici regalo) |
| Save the Date | ~€39 | Sì |
| Save the Date 3D Pop-Up | €39 | Sì, ultimo |
| Proposal per testimoni e damigelle | ~€29 | No |

| Funzione | Essential | Complete |
|---|---|---|
| Busta animata, copertina, countdown | Sì | Sì |
| Programma per giorno, luoghi con mappa e calendario | Sì | Sì |
| Dress code, la nostra storia, sezione libera | Sì | Sì |
| Giorni di festa | 1 | fino a 3 |
| Lingue | 1 | fino a 3 |
| Musica | brani base | tutta la libreria |
| Conferma di presenza semplice (nome, sì o no, numero di persone) | Sì | Sì |
| RSVP per giorno (+1, bambini, allergie, note, export, promemoria) | — | Sì |
| Galleria, lista nozze/IBAN, viaggio e alloggi, FAQ, gratta e scopri | — | Sì |
| PIN per nucleo familiare | — | Sì |

Dopo la pubblicazione l’area sposi propone Save the Date e Pop-up 3D con gli stessi dati già compilati. Musica: solo brani propri con diritti commerciali, caricati dall’admin; gli utenti non caricano audio.

## Esperienza degli sposi

Tutto dal telefono, in pochi minuti; la bozza si salva da sola. Le schermate sono nella pagina “Direzione 4” del canvas Piattaforma, scenario 1.

1. **Accesso**: email, poi codice OTP a 6 cifre (scade in 10 minuti, rinvio dopo 30 secondi).
2. **Si comincia**: in una schermata scelgono la busta, inseriscono nomi, data e luogo, quanti giorni dura la festa (1–3) e le lingue (italiano + inglese). CTA “Crea la bozza, gratis”.
3. **Editor a 6 passi**: Giorni · Sezioni · Foto · Musica · Lingue · Link. Sezioni per giorno con interruttori e riordino; aiuto AI per scrivere i testi; anteprima sempre raggiungibile.
4. **Anteprima** a schermo intero con filigrana “Anteprima · Unfold”, selettore IT/EN, “Invia a me”.
5. **Pubblica**: “Ho un codice regalo” (validazione immediata) oppure “Non ce l’ho” (lista d’attesa con posti limitati, la bozza resta salvata). PIN dell’invito e noindex.
6. **Pubblicato**: “La busta è partita”; link da copiare, WhatsApp, email, QR, PIN; blocco referral “Regalate un invito”; proposta di Save the Date e Pop-up 3D.
7. **Area sposi**: aperture, presenze e assenti; ultime risposte; modifica e ripubblica; cambio busta gratis fino a una data; PIN e privacy; download offline e video; richiesta di parere e link regalo. Navigazione: Home, Ospiti, Inviti, Aiuto.
8. **Risposte degli ospiti**: per giorno, conteggio presenze, vegetariani, bambini e note per la cucina, ricerca, “Ricorda” a chi non ha risposto, export per il catering.

Da computer l’editor mostra i passi a sinistra, i campi al centro e l’anteprima dal vivo a destra.

Regole: modifiche illimitate fino all’evento; “Ripubblica” mantiene il link; cambio slug con redirect dal vecchio; cambio busta gratis per 7 giorni dalla pubblicazione.

## Esperienza del wedding planner

Il planner gestisce tutti i matrimoni dei suoi clienti da un’unica area, Unfold Pro; gli sposi intervengono solo per rivedere e approvare. Schermate: canvas Piattaforma, scenario 2.

1. **Ingresso planner**: profilo dello studio (nome, email di lavoro, zona, matrimoni all’anno), poi logo e anteprima della firma “Curato da”. L’account resta “in attesa” finché l’admin non lo approva come partner di lancio.
2. **I miei matrimoni** (desktop): contatori (in preparazione, da approvare, online, ospiti che hanno risposto), filtri, ricerca, una scheda per coppia con stato Bozza / Dagli sposi / Online / Concluso. A lato: inviti partner disponibili (es. 6 su 10).
3. **Nuovo invito per una coppia**: nomi, data, location, email degli sposi; busta; marchio attivo o no. Due scelte: “Lo preparo io” (gli sposi rivedono e approvano) o “Lo prepariamo insieme” (gli sposi possono modificare); risposte degli ospiti “a voi e agli sposi” o “solo a voi”. Poi si apre lo stesso editor dello scenario 1.
4. **Scheda del matrimonio**: avanzamento (preparato → inviato agli sposi → approvazione → online), commenti degli sposi da segnare “Sistemato”, accessi, elenco ospiti per nucleo con persone, tavolo e PIN, import da Excel ed export per catering e tavoli.
5. **Approvazione degli sposi** (telefono, link magico senza account): vedono l’invito come gli ospiti, commentano un punto preciso o premono “È perfetto, approviamo”. Dopo l’approvazione il planner pubblica.
6. **Planner da telefono**: “Oggi” con le cose da fare, prossimi matrimoni con avanzamento delle risposte, ultime risposte, codice partner da copiare, pulsante + per un nuovo invito.

Regole: un invito partner si scala solo quando l’invito va online; collaboratori dello studio con ruoli (modifica / sola lettura); il planner non vede i dati sanitari degli ospiti se la coppia non lo autorizza (da confermare).

## Contenuto dell’invito

L’invito è una busta che si apre su una pila di sezioni; ogni giorno di festa ha le sue sezioni e le sue risposte. Ogni template deve avere lo stile per tutte le sezioni.

- **Sezioni fisse**: busta e copertina (sempre prima), chiusura e firma (sempre ultima).
- **Sezioni attivabili e riordinabili**: programma, come arrivare, conferma presenza, conto alla rovescia, dress code, la nostra storia, galleria, lista nozze/IBAN, viaggio e alloggi, FAQ, gratta e scopri, sezione libera (anche più volte).
- **Più giorni**: fino a 3 (es. welcome party venerdì, matrimonio sabato, brunch domenica); programma e RSVP per giorno; ogni ospite può essere invitato solo ad alcuni giorni.
- **Lingue**: l’italiano è la lingua principale; la traduzione inglese viene proposta in automatico e rivista dagli sposi; l’ospite sceglie la lingua con un tocco. Testi fissi dell’interfaccia già tradotti.
- **RSVP**: presenza per giorno, accompagnatori, bambini, esigenze alimentari, note; scadenza; promemoria a chi non ha risposto; un PIN per nucleo abbina le risposte.
- **Privacy**: noindex, PIN opzionale per l’intero invito, nessun dato degli ospiti visibile ad altri ospiti.

Su mobile il riordino usa trascinamento e frecce su/giù.

## Lancio: lista d’attesa, codici regalo e referral

Nell’MVP nessuno paga: gli inviti si pubblicano con codici regalo assegnati dalla lista d’attesa della landing, a posti limitati e a discrezione del titolare.

- **Lista d’attesa** (già online): form con nome, email, mese e anno del matrimonio (facoltativi), consenso; Brevo con doppio opt-in tramite Cloudflare Worker e Turnstile. La piattaforma legge da qui chi è in coda.
- **Codici regalo**: monouso, legati a prodotto e livello (di norma Invito Complete), con scadenza; inviati dall’admin; usati alla pubblicazione. Formato `UNFOLD-XXXX`.
- **Referral sposi**: ogni coppia ha un link regalo; la coppia invitata riceve anch’essa un invito gratuito finché ci sono posti; chi porta amici sale nella coda.
- **Codice partner planner**: le coppie iscritte con il codice dello studio gli aggiungono un invito partner.
- **Contatore pubblico**: mostrato solo sopra una soglia e solo con numeri reali.
- **Pareri**: dopo la pubblicazione e dopo l’evento si chiede un parere scritto o video, dichiarato come prodotto regalato; l’admin approva prima di usarlo.
- **Termini**: la clausola sull’assegnazione discrezionale dei posti gratuiti è nei termini della landing; da verificare il DPR 430/2001 sulle manifestazioni a premio.
- **Dopo l’MVP**: Stripe sostituisce il codice regalo nello stesso passo di pubblicazione; il resto del flusso non cambia.

## Architettura tecnica e modello dati

Due parti separate: la piattaforma (Vercel + Supabase) e gli inviti pubblicati e l’RSVP su Cloudflare, che restano online anche se la piattaforma è spenta. Cloudflare sta davanti a tutto il dominio.

| Componente | Servizio | Ruolo |
|---|---|---|
| Landing | Già online (statica) | Resta com’è; la piattaforma vive su `/app`, `/pro`, `/admin` e si integra |
| Piattaforma | Next.js (App Router, TypeScript) su Vercel | Editor, area sposi, Unfold Pro, backoffice; i18n con next-intl |
| Dati, login, foto | Supabase | Postgres con RLS, Auth OTP via email, Storage |
| Inviti pubblicati | Cloudflare R2 + Worker/Pages | HTML statico generato alla pubblicazione, servito su `/<slug>` |
| RSVP | Cloudflare Workers + D1 | Indipendente dalla piattaforma |
| Lista d’attesa | Brevo + Worker esistente | Doppio opt-in; sincronizzazione verso Supabase |
| Email | Resend (o Brevo transazionale) | OTP, conferme, notifiche, promemoria, approvazioni |
| Automazioni | n8n sul VPS | Pareri, video MP4, report |
| Pagamenti | Stripe dopo l’MVP | Stesso passo “Pubblica” |

**Template guidati da schema**: ogni template è un componente React con uno schema JSON di campi, sezioni e vincoli. Editor, validazione, anteprima e pubblicazione si generano dallo schema; un nuovo template non tocca l’editor.

**Modello dati iniziale**

- `profiles` (ruolo: couple | planner | collaborator | admin)
- `studios` (planner: nome, logo, firma, zona, stato partner, crediti partner, codice partner) e `studio_members` (ruolo nello studio)
- `invitations` (owner, studio_id facoltativo, prodotto, livello, template, slug, stato: draft | in_review | published | archived, giorni jsonb, contenuto jsonb, lingue, pin, published_at, expires_at)
- `invitation_access` (sposi collegati a un invito del planner: modalità review | edit, token del link di approvazione)
- `review_comments` (commenti degli sposi su una sezione, stato aperto/sistemato) e `approvals`
- `guests` (nuclei: nome, persone, giorni invitati, tavolo, PIN)
- `templates`, `music_tracks`
- `gift_codes` (codice, prodotto, livello, scadenza, origine: waitlist | referral | partner, used_by, used_at)
- `waitlist_entries` (sincronizzati da Brevo), `referrals` (chi ha invitato chi, codice usato)
- `reviews` (pareri scritti o video, consenso, stato)
- `funnel_events`, `audit_log`
- D1: `rsvp_responses` (invitation_id, guest_id, giorno, presenza, accompagnatori, bambini, esigenze alimentari, note, lingua, created_at)

## Sicurezza e privacy

Livello alto fin dall’MVP: la sicurezza è un requisito di ogni fase, non una fase finale.

- **Accesso**: sposi e planner con OTP via email, sessioni brevi, rate limiting su invio e verifica; link di approvazione monouso con scadenza; admin con 2FA obbligatoria (passkey o TOTP) e audit log.
- **Dati**: RLS su ogni tabella; un planner vede solo gli inviti del suo studio; gli sposi solo i loro; le esigenze alimentari sono dati sanitari (GDPR), minimizzate e cancellate dopo l’evento.
- **Perimetro**: Cloudflare WAF, Turnstile su OTP, lista d’attesa, approvazioni e RSVP; CSP rigorosa, HSTS e header di sicurezza.
- **Upload**: tipi e dimensioni limitati, ricodifica delle immagini, rimozione EXIF/GPS; import Excel degli ospiti validato.
- **Codice**: nessun segreto nel repository, Dependabot, npm audit e scansione in CI, backup giornalieri.
- **Inviti**: noindex, PIN opzionale, slug riservati.
- **Verifiche**: revisione di sicurezza prima dell’MVP; penetration test prima di Stripe.
- **Legale**: privacy policy, cookie banner, termini con la clausola sui posti gratuiti; accordo per il trattamento dati con i planner (responsabili del trattamento) da preparare.

## Backoffice

Pannello `/admin` con 2FA obbligatoria; la prima schermata è la panoramica di lancio.

- **Panoramica di lancio**: iscritti in lista, codici assegnati sui posti di lancio, inviti pubblicati, quota da referral; iscritti per settimana; da dove arrivano (Reels/TikTok, referral, fiere con QR, conoscenti); coda delle coppie ordinate per data del matrimonio con “Invia codice” e “Assegna N posti gratuiti”.
- **Lista d’attesa e referral**: chi ha portato chi, sorgente (`?ref=`), stato della bozza.
- **Codici regalo**: generazione per prodotto e livello, scadenza, nota, revoca, export CSV.
- **Planner**: richieste di partner, approvazione, crediti partner assegnati e usati.
- **Inviti pubblicati**: anteprima, sblocco, ripubblicazione, supporto; nessun accesso alle risposte degli ospiti.
- **Pareri e foto**: approvazione con verifica del consenso.
- **Template e musica**: pubblica, nascondi, in evidenza; caricamento brani con diritti verificati.
- **Statistiche**: funnel dell’editor (dove si abbandona), tempo alla pubblicazione, aperture degli inviti.

## Costi

Costi fissi stimati in circa €50–70 al mese a piattaforma attiva; archiviare gli inviti costa quasi zero. Prezzi letti a novembre 2026, da riverificare al momento dell'acquisto.

| Voce | Costo | Note |
|---|---|---|
| Vercel Pro | $20/mese | Include $20 di credito d'uso ([fonte](https://docs.vercel.com/docs/plans/pro-plan)) |
| Supabase Pro | $25/mese | Il piano gratuito mette in pausa i progetti inattivi ([fonte](https://supabase.com/blog/pricing)) |
| Email transazionali | €0 all'inizio, poi ~€20/mese | Stima approssimativa |
| Cloudflare R2 (inviti) | 10 GB gratis, poi $0,015/GB al mese | Traffico in uscita gratuito ([fonte](https://developers.cloudflare.com/r2/pricing)) |
| Dominio .com su Cloudflare | ~$10/anno | Prezzo di costo, rinnovo uguale |
| Privacy e cookie (iubenda) | ~€30–100/anno | Stima approssimativa |
| Stripe (dopo l'MVP) | 1,5% + €0,25 per carte UE standard | +1% + €0,30 per carte internazionali; €20 per chargeback ([fonte](https://stripe.com/es-fi/pricing)) |

**Archivio inviti:** un invito da ~20 MB costa circa €0,004 all'anno; 1.000 inviti circa €0,15 al mese; 10.000 circa €3 al mese.

**Creazione:** soprattutto tempo di sviluppo (design, wizard, 9 template MVP), accorciato da Claude Design e Claude Code.

## Brand e design

La piattaforma usa lo stesso linguaggio della landing unfoldinvites.com: emozione prima di tutto, fasce verdi piene, superfici avorio, forme morbide.

| Token | Valore |
|---|---|
| Accento (bottoni, fasce) | verde salvia `#4F6B5A`, hover `#3E5547` |
| Verdi scuri | `#2F4237` (planner, blocchi referral), `#26362D` (anteprima, admin) |
| Superfici | avorio `#FAF7F2`, crema `#F3EEE7`, bordi `#EDE8E1`, campi `#D8D0C5` |
| Dettagli | champagne `#E7DCC6`, verde chiaro `#E4EBE6` (stati positivi) |
| Testo | `#2A2622`, secondario `#4A443E`, terziario `#7A7068` |
| Cornice telefono | `#1E2A23` |
| Titoli | Playfair Display 400, corsivo per la parola emotiva |
| Testi | Montserrat 400/500/600; etichette maiuscole 10 px con spaziatura 0,18 em |
| Forme | bottoni e campi a pillola (`999px`), card 18–28 px, touch target ≥ 44 px, testo ≥ 16 px nei campi |
| Logo | busta con lembo champagne o salvia + “Unfold” con sola iniziale maiuscola; “PRO” in pillola champagne per l’area planner |

Il canvas Brand e design system usa ancora Cormorant Garamond + Inter: per la piattaforma prevale la landing (Playfair + Montserrat). Per l’arabo, in futuro: Amiri e Noto Sans Arabic.

## Ambienti

Tre ambienti separati, così nessuna prova tocca il sito vero o i dati delle coppie.

| Ambiente | A cosa serve | Come |
|---|---|---|
| Locale | Sviluppo | Supabase CLI, dati finti da script di seed (sposi, planner, ospiti) |
| Staging | Collaudo | Anteprima Vercel per ogni PR, Supabase, R2, D1 e lista Brevo separati, sottodominio protetto da password, email intercettate |
| Produzione | Il sito vero | Si aggiorna solo dopo il collaudo in staging |

Segreti diversi per ambiente, mai nel repository; mai dati reali in staging; Stripe in modalità test quando arriverà. CI con lint, typecheck, test, npm audit e scansione del codice.

## Fasi di sviluppo e roadmap

Obiettivo: MVP per gli sposi online tra fine gennaio e il 7 febbraio 2027, in tempo per le fiere sposi di fine gennaio; con ~10 ore a settimana il calendario è stretto, quindi Unfold Pro e Pop-Up 3D possono slittare dopo il lancio senza bloccarlo.

| Fase | Contenuto | Settimane indicative |
|---|---|---|
| 0 · Fondamenta | Repo, ambienti, CI, auth OTP, ruoli, RLS, i18n, design token della landing | 22 dic – 4 gen |
| 1 · Template ed editor | Template a schema (Madreperla per primo), “Si comincia”, editor a 6 passi, più giorni, IT/EN, anteprima con filigrana | 5 – 18 gen |
| 2 · Pubblicazione e RSVP | HTML statico su R2, routing `/<slug>`, slug riservati, redirect, PIN, Worker + D1 per RSVP per giorno | 12 – 25 gen |
| 3 · Area sposi e lancio | Codici regalo, lista d’attesa collegata, referral, pagina Pubblicato, area sposi, risposte, export, offline ZIP | 19 gen – 1 feb |
| 4 · Backoffice | Panoramica di lancio, codici, coda, inviti, pareri, template e musica, funnel | 26 gen – 1 feb |
| 5 · Collezioni e hardening | Santorini e Zagara, 3 Save the Date, revisione di sicurezza, test su telefoni economici, privacy | 26 gen – 7 feb |
| 6 · Unfold Pro | Studio, nuovo invito per coppia, approvazione degli sposi, scheda matrimonio, ospiti con import, codice partner | febbraio, per i partner di lancio |
| 7 · Pop-Up 3D | 3 Save the Date 3D Pop-Up | dopo il lancio |

Dopo l’MVP (MMP): Stripe e valute, penetration test, video MP4 ricordo, proposal per testimoni, mercato inglese, prezzi per i planner.

## Documenti di riferimento

In caso di contrasto vale questo documento, poi i design.

| Documento | A cosa serve |
|---|---|
| [Unfold — Piattaforma](https://claude.ai/artifact/H9PgHS1A6cRDA5LBJ9Mxu2) | Design delle schermate: pagina “Direzione 4 · come la landing”, scenario 1 (sposi) e scenario 2 (planner) |
| [Unfold — Landing lista d’attesa](https://claude.ai/artifact/NHwzQqUdLDGhvBEdwYgjBf) | Riferimento visivo e copy della landing online |
| [Strategia e piano marketing di lancio](https://claude.ai/artifact/Qx4aakEuaUwnVTjyysPKJz) | Pubblico, offerta, canali, metriche |
| [Brand e design system](https://claude.ai/artifact/Q1YbZv8k6bUNDoiWhMn6oy) | Logo e componenti di base (tipografia superata dalla landing) |
| [Brief invito vetrina](https://claude.ai/code/artifact/df04fa9e-0c0e-4f11-a883-219c16c91dff) | Come sono fatti gli inviti e le aperture |
| [Demo degli inviti](https://davdicadev.github.io/unfoldinvites-inviti/) | Prototipi funzionanti di Madreperla, Santorini, Zagara (invito, Save the Date, Pop-Up) |
| CLAUDE.md, SVILUPPO-LANDING.md, SVILUPPO-INVITO-VETRINA.md | Istruzioni per Claude Code nel repository |

## Da fare e domande aperte

- Chiedere al commercialista: IVA/OSS in forfettario per servizi digitali UE, quale ditta usare, fatturazione ai planner
- Verificare il DPR 430/2001 sull’invito gratuito e far rivedere termini e privacy
- Preparare l’accordo per il trattamento dati con i planner
- Verificare che il piano Suno dia i diritti commerciali sui brani
- Bloccare gli handle social @unfoldinvites
- Scegliere il fornitore email transazionale (Resend o Brevo)

Domande aperte:

- Prezzo per i planner: tariffa per invito o abbonamento annuale con inviti inclusi?
- Quanti inviti partner per studio durante il lancio (proposta: 10)?
- Il planner vede le esigenze alimentari degli ospiti o solo i totali per il catering?
- Soglia minima per mostrare il contatore pubblico della lista d’attesa.
- Prezzi definitivi prima di Stripe.

## Lean Canvas

Unfold in una pagina: ogni riga si modifica direttamente nella tabella.

| Blocco | Contenuto |
|---|---|
| Problema | Le partecipazioni di carta costano e richiedono tempo; gli inviti digitali di qualità passano da un designer, costano €175–975 e arrivano in 7–14 giorni; raccogliere le conferme degli ospiti è faticoso |
| Segmento clienti | Coppie italiane che si sposano nei prossimi 6–18 mesi; poi coppie di lingua inglese; wedding planner (Unfold Pro) con i partner di lancio; poi location, fotografi, atelier |
| Early adopter | Coppie attive sui social e nei gruppi di sposi, abituate a organizzare dal telefono |
| Proposta di valore | Un invito che gli ospiti aprono come una busta vera: l'emozione della carta, in digitale, creato da soli in pochi minuti |
| Soluzione | Mini-siti di matrimonio con wizard self-service, anteprima gratuita, RSVP integrato, Save the Date e 3D Pop-Up |
| Canali | Short quotidiani su Instagram e YouTube, gruppi di sposi, Matrimonio.com, passaparola degli ospiti; wedding planner partner con codice partner |
| Ricavi | Prezzo per invito (Essential ~€59, Complete ~€119), Save the Date e 3D Pop-Up a prezzo unico; planner: modello da definire (per invito o abbonamento) |
| Costi | Hosting e servizi ~€50–70 al mese, dominio, privacy, commissioni Stripe; soprattutto tempo di sviluppo e produzione contenuti |
| Metriche chiave | Coppie che completano il wizard, inviti pubblicati, click su "Acquista" nell'MVP, video-recensioni raccolte, follower e richieste demo dai social |
| Vantaggio difficile da copiare | Prezzo e velocità senza designer, musica propria, produzione di contenuti automatizzata |

