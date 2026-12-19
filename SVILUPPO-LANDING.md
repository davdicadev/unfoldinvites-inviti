# Landing lista d'attesa Unfold — guida per Claude Code

Questa guida accompagna il design della landing "Unfold — Landing lista d'attesa", disegnato in Claude Design. È composto da tre schermate: Landing, Dopo l'iscrizione, Termini.
Sull'aspetto visivo prevale il design; su prodotto, sicurezza e architettura prevale il CLAUDE.md del progetto.

---

## 1. Obiettivo

Una landing statica su **unfoldinvites.com** che fa tre cose:
- presenta il prodotto e le 3 collezioni (Madreperla, Santorini, Zagara);
- raccoglie iscrizioni alla **lista d'attesa**, con la promessa di un **invito gratuito al lancio**;
- fa crescere la lista con un **link referral**.

In questa fase **non si citano prezzi né sconti**. I posti gratuiti sono **limitati** e vengono assegnati **a discrezione del titolare** in base alla disponibilità (vedi la pagina Termini).

---

## 2. Stack e hosting

- **Pagine statiche** (HTML/CSS/JS con Vite oppure Astro) su **Cloudflare Pages**, dominio unfoldinvites.com.
- **Cloudflare Worker** per tre endpoint:
  - `POST /api/waitlist`: iscrizione;
  - `GET /api/count`: numero di iscritti confermati;
  - `GET /api/referrals?code=…`: numero di amici confermati per un codice referral.
- **Brevo** per la gestione dei contatti, l'email di conferma (doppio opt-in) e la newsletter.
- **Cloudflare Turnstile** sul form, contro i bot.
- Le demo restano dove sono oggi, linkate dalle card. Più avanti si potranno spostare su `unfoldinvites.com/demo/...`.

---

## 3. Pagine e lingue

| Pagina | Percorso |
|---|---|
| Landing | `/` |
| Dopo l'iscrizione | `/grazie` |
| Termini della lista d'attesa | `/termini` |
| Privacy policy, Cookie policy | `/privacy`, `/cookie` (testi da fornire) |

- Lingua principale **italiano**. **Inglese** con `?lang=en` e anche con `/en/` (stesse pagine tradotte).
- Tag `hreflang` tra le due versioni. Il selettore IT · EN mantiene la pagina corrente.
- Tutti i testi stanno in `i18n/it.json` e `i18n/en.json`. La traduzione inglese va proposta e fatta approvare.
- Nella versione inglese le demo si aprono nella loro versione EN (`*-en.html`).

---

## 3b. Versione mobile

Il design ha una tavola dedicata **"Landing — mobile"** (390 px). Va seguita sotto i 768 px di larghezza; la tavola desktop vale da 1024 px in su, e in mezzo si adatta.

- **Menu:** logo, selettore IT · EN e bottone a icona che apre un menu a tutto schermo con le voci di navigazione.
- **Apertura:** bottoni a tutta larghezza, telefoni a ventaglio più piccoli sotto il testo, schede fluttuanti ai lati.
- **Collezioni:** carosello orizzontale con scorrimento a scatti (`scroll-snap`), pallini di posizione e barra di scorrimento nascosta.
- **"Un link, tre emozioni":** card orizzontali (telefono piccolo a sinistra, testo a destra).
- **"Tutto incluso":** schede scorrevoli in orizzontale, telefono e descrizione sotto.
- **Barra fissa in basso** con "Richiedi l'invito gratuito": compare dopo che l'apertura esce dallo schermo e sparisce quando il form è visibile.
- Tutti gli elementi toccabili sono di almeno 44 px.

## 4. Form e flusso di iscrizione

**Campi**
- Nome e email: obbligatori.
- Mese e anno del matrimonio: facoltativi.
- Consenso alla newsletter: casella **non pre-spuntata**, obbligatoria, con link a privacy e termini.
- Turnstile invisibile.

**Flusso**
1. Il form invia al Worker `POST /api/waitlist` con nome, email, mese, anno, `ref` (se presente) e lingua.
2. Il Worker valida Turnstile, applica un rate limit per IP e controlla il formato dei dati.
3. Il Worker crea il contatto su **Brevo** (API, chiave solo nel Worker) con:
   - **doppio opt-in**: Brevo manda l'email di conferma;
   - attributi `NOME`, `MESE_MATRIMONIO`, `ANNO_MATRIMONIO`, `LINGUA`, `REF_CODE` (codice personale generato, es. `giulia7k`), `REFERRED_BY` (codice di chi l'ha invitato), `DATA_ISCRIZIONE`.
4. Redirect a `/grazie?code=<REF_CODE>&n=<nome>`. La pagina mostra il link personale `unfoldinvites.com/?ref=<REF_CODE>`, i bottoni "Copia link" e "Condividi su WhatsApp" (`https://wa.me/?text=…` con un messaggio precompilato) e il numero di amici confermati.
5. Se l'email è già iscritta: messaggio cordiale, senza rivelare dati, e reinvio del link personale.

**Referral**
- `?ref=` in qualsiasi URL viene salvato in un cookie di prima parte per 30 giorni e inviato con il form.
- Contano **solo gli iscritti che hanno confermato l'email**. Si escludono le auto-iscrizioni (stessa email o stesso dominio usa-e-getta).

**Contatore**
- `GET /api/count` legge da Brevo il numero di contatti confermati nella lista e lo tiene in cache 5–10 minuti (Cache API o KV).
- Sulla landing il numero appare **solo sopra una soglia** (configurabile, es. 50). Sotto la soglia il testo viene nascosto.
- La barra "Posti gratuiti assegnati [N] su [TOT]" è configurabile. **Usare solo numeri reali**: se non c'è un dato reale, si nasconde la barra.

---

## 5. Animazioni

Tutte sobrie ed eleganti, solo con `transform` e `opacity`. Con `prefers-reduced-motion: reduce` diventano semplici dissolvenze o vengono disattivate.

| Dove | Animazione | Dettagli |
|---|---|---|
| Hero, al caricamento | Ingresso in sequenza | Riga sopra il titolo → titolo (parola per parola o riga per riga) → paragrafo → bottoni → punti di fiducia. Dissolvenza + salita di 16 px, 600 ms, intervallo 80 ms, `cubic-bezier(.2,.7,.2,1)` |
| Hero, telefoni | Ingresso a ventaglio | Il telefono centrale sale dal basso; i due laterali ruotano da 0° a ±7° allontanandosi. 900 ms, dopo il titolo |
| Hero, telefoni | Fluttuazione continua | Movimento verticale di ±6 px, 6 s in loop, sfasato tra i tre telefoni |
| Hero, sigillo | Respiro | Scala 1 → 1,06 → 1 ogni 2,4 s, con alone che si espande e svanisce. Si ferma dopo 3 cicli |
| Hero, schede fluttuanti | Comparsa | "Zia Paola ha confermato" e "Mancano 178 giorni" entrano con dissolvenza + scala 0,95 → 1, a 1,2 s e 1,6 s |
| Hero, decorazione | Rotazione lenta | Il motivo circolare in alto a destra ruota di 360° in 120 s |
| Barra dei numeri | Conteggio | I numeri contano da 0 al valore quando entrano nello schermo (800 ms) |
| Tutte le sezioni | Comparsa allo scorrere | `IntersectionObserver`, dissolvenza + 24 px, 700 ms, una volta sola. Card e telefoni in sequenza (100 ms) |
| Card collezioni | Hover (desktop) | La card sale di 6 px e l'ombra si intensifica. Lo screenshot nel telefono scorre lentamente verso il basso, come un'anteprima |
| "Un link, tre emozioni" | Sequenza guidata | Quando la sezione entra: il messaggio WhatsApp arriva con un rimbalzo leggero, poi la GIF della busta parte, poi il pulsante "Ci sarò" si attiva |
| "Tutto incluso" | Tab | Cambio tab con dissolvenza incrociata dello screenshot nel telefono (300 ms). Rotazione automatica ogni 4 s finché l'utente non tocca un tab |
| Lista d'attesa | Barra dei posti | La barra si riempie da 0 al valore quando entra nello schermo (1,2 s) |
| Bottoni | Hover / tocco | Leggero schiarimento + scala 0,98 al tocco |
| Pagina /grazie | Busta | L'icona della busta si apre (il lembo ruota), poi compare il titolo |

---

## 6. Immagini da produrre

I riquadri "picture slot" del design vanno riempiti. Le immagini migliori sono **screenshot e registrazioni reali delle demo**: mostrano il prodotto vero.

| Riquadro | Contenuto | Come produrlo |
|---|---|---|
| Hero, telefono centrale | Busta Madreperla chiusa | Già disegnato in HTML: tenerlo così (animabile) |
| Hero, telefoni laterali | Copertine Zagara e Santorini | Screenshot reali delle demo, 390×844 |
| Card collezioni (3) | Copertina di ogni collezione | Screenshot reali 390×844; su hover, uno screenshot lungo della pagina intera |
| "Aprono la busta" | Apertura della busta | Registrazione schermo della demo → video MP4/WebM in loop, 3–4 s, senza audio, ≤ 600 KB |
| "Tutto incluso" | Uno screenshot per ogni tab | Screenshot reali della sezione corrispondente in una demo |
| "Disegnati in Italia" | Foto still life | Da generare (prompt sotto) |
| Anteprima social (Open Graph) | 1200×630 | Da generare o comporre con logo + telefono |

**Prompt per la foto "Disegnati in Italia"** (ChatGPT, formato 5:4):

> Fotografia editoriale still life, luce naturale morbida da finestra laterale, su un tavolo di lino color avorio: una busta in carta di cotone color crema chiusa con un sigillo di ceralacca verde salvia, accanto uno smartphone moderno con lo schermo che mostra un invito di matrimonio elegante con busta e sigillo, un rametto di ulivo, un nastro di seta salvia sfilacciato, una penna stilografica. Palette: avorio, crema, verde salvia, oro tenue. Profondità di campo ridotta, grana fine da pellicola, stile rivista di matrimoni di lusso italiana, inquadratura dall'alto a 45 gradi, molto spazio negativo, nessun testo leggibile, nessuna persona.

**Prompt alternativo per l'anteprima social** (ChatGPT, formato 1200×630):

> Composizione orizzontale su sfondo verde salvia pieno (#4F6B5A): a destra tre smartphone a ventaglio che mostrano inviti di matrimonio digitali eleganti (busta con sigillo di ceralacca, una porta blu sul mare, una baia con limoni); a sinistra spazio vuoto per il testo. Ombre morbide, motivo circolare sottile in trasparenza nell'angolo, stile pulito ed editoriale, nessun testo.

Tutte le immagini vanno esportate in **AVIF/WebP** con dimensioni responsive e caricate in differita sotto la piega.

---

## 7. SEO, condivisione e analytics

- Title: "Unfold — Inviti di matrimonio digitali che si aprono come una busta vera". Meta description di circa 150 caratteri.
- Open Graph e Twitter Card con l'immagine 1200×630, così il link su WhatsApp e Instagram mostra una bella anteprima.
- Dati strutturati `Organization` e `FAQPage`.
- Analytics rispettosi della privacy, **senza cookie** (es. Cloudflare Web Analytics), per evitare il banner cookie se possibile.
- Eventi da tracciare: click su "Apri l'invito" per collezione, apertura del form, iscrizione completata, iscrizione da referral, condivisione WhatsApp.

---

## 8. Sicurezza e privacy

- La chiave API di Brevo è solo nel Worker (secret), mai nel codice del sito.
- Turnstile + rate limit per IP su `/api/waitlist`; validazione lato server di tutti i campi.
- Header di sicurezza: CSP rigorosa, HSTS, `X-Content-Type-Options`, `Referrer-Policy`.
- Nessun dato personale nei log. I codici referral non devono rivelare l'email.
- Testi di privacy policy e termini **da far verificare** a un legale o al commercialista prima della messa online. Va verificato anche se l'iniziativa degli inviti gratuiti rientra nella normativa su concorsi e operazioni a premio (DPR 430/2001).

---

## 9. Test e criteri di accettazione

- [ ] Fedele al design a 390, 768 e 1440 px di larghezza
- [ ] Iscrizione completa: form → email di conferma Brevo → contatto confermato con tutti gli attributi
- [ ] Referral: iscrizione da `?ref=` registrata e conteggiata solo dopo conferma
- [ ] Contatore e barra nascosti sotto soglia o senza dati reali
- [ ] `?lang=en` e `/en/` mostrano la versione inglese; le demo si aprono in inglese
- [ ] Animazioni fluide su un telefono economico; movimento ridotto rispettato
- [ ] Lighthouse mobile ≥ 90 per prestazioni, accessibilità e SEO
- [ ] Anteprima del link corretta su WhatsApp

---

## 10. Modo di lavorare

Procedi per fasi e fermati per una revisione alla fine di ciascuna:
1. Pagine statiche fedeli al design
2. Animazioni
3. Worker + Brevo + Turnstile
4. Referral e contatore
5. Versione inglese
6. SEO e test

Se manca un'informazione, **chiedi** invece di inventare.
