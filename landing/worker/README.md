# Worker della lista d'attesa

Riceve il form della landing (`POST /api/waitlist`) e iscrive la coppia su Brevo con il double opt-in.
È un Cloudflare Worker indipendente dal resto della piattaforma.

## Cosa fa a ogni iscrizione

1. Accetta solo richieste dai siti in `ALLOWED_ORIGINS` (CORS).
2. Limite di 5 tentativi al minuto per indirizzo IP (`RATE_LIMITER`).
3. Controlla tutti i campi lato server: nome, email (niente indirizzi usa-e-getta), mese, anno, codice amico, lingua.
4. Verifica il token Turnstile con la chiave segreta.
5. Se l'email è già in lista non rivela nulla: risponde `exists` e le rimanda il link personale
   (o l'email di conferma, se non ha ancora confermato), al massimo una volta all'ora.
6. Altrimenti crea il codice personale (es. `giulia7k2qm`: nome + 5 caratteri casuali, non deriva dall'email)
   e chiede a Brevo l'email di conferma. Il contatto entra nella lista solo dopo il click.
7. L'amico che ha invitato (`REFERRED_BY`) viene registrato solo se il suo codice esiste e non è il proprio.

Nei log finisce solo il passaggio che è fallito, mai nomi, email o contenuto del form.
In KV si salvano solo `codice → impronta dell'email` (SHA-256 con sale) e viceversa.

## Numeri (fase 4)

- `GET /api/count` → `{count}`: coppie **confermate** nella lista Brevo. Sotto `COUNT_THRESHOLD` (50) risponde
  `{count: null}`, così i numeri piccoli non compaiono da nessuna parte. In cache per 10 minuti (KV).
- `GET /api/referrals?code=…` → `{count}`: amici che si sono iscritti **e hanno confermato** dal link personale.
  Le auto-iscrizioni e le email usa-e-getta sono già escluse all'iscrizione. Un codice inesistente vale 0
  senza chiamare Brevo. In cache per 5 minuti (KV).

## Eventi (fase 6)

- `POST /api/event` (dal sito, `text/plain`): `demo_open` (collezione/prodotto/lingua), `form_open`,
  `share_whatsapp`, `share_copy`. Il Worker aggiunge da sé `signup` e `signup_ref` quando un'iscrizione va a buon fine.
  Solo contatori per giorno in un Durable Object con SQLite (`EventCounter`): niente IP, cookie o identificativi.
  Nomi e dettagli arrivano da liste chiuse; origini sconosciute rifiutate; massimo 5 eventi al minuto per IP.
- `GET /api/stats?key=…`: tabella degli eventi (7 giorni, 30 giorni, totale). Senza il segreto `STATS_KEY`
  la pagina non esiste (404). Le iscrizioni **confermate** restano su Brevo.

Risposte del form: `200 {status:"ok", code}`, `200 {status:"exists"}`, `400 {error:"nome"|"email"|"email_disposable"}`,
`403 {error:"turnstile"|"origin"}`, `429` troppi tentativi, `502/503` problema con Brevo o configurazione.

## Comandi

```bash
cd landing/worker
npm install
npm test           # test con Brevo e Turnstile simulati
npm run typecheck
npm run dev        # Worker in locale (serve un file .dev.vars, vedi .dev.vars.example)
```

## Stato della configurazione

- Brevo: lista #4, modello di conferma #5 (con tag `optin`, obbligatorio per il double opt-in),
  modello "sei già in lista" #6, dominio autenticato, blocco IP disattivato per le chiavi API.
- Cloudflare: spazio KV `unfold-waitlist` (giurisdizione UE), Worker `unfold-waitlist` collegato a GitHub
  (cartella `landing/worker`, deploy automatico a ogni aggiornamento del branch di produzione).
  Durable Object `EventCounter` per gli eventi (creato dal deploy, migrazione `v1`).

## Messa online (una volta sola)

### Brevo
1. Lista "Lista d'attesa": il suo numero va in `BREVO_LIST_ID` (`wrangler.jsonc`).
2. Attributi dei contatti: `NOME` (testo), `MESE_MATRIMONIO` (numero), `ANNO_MATRIMONIO` (numero),
   `LINGUA` (testo), `REF_CODE` (testo), `REFERRED_BY` (testo), `DATA_ISCRIZIONE` (data).
3. Modello email di **conferma** (double opt-in) in italiano, con il link `{{ doubleoptin }}` sul bottone
   e il **tag `optin`** nelle impostazioni del modello (senza, Brevo risponde "An active DOI template does not exist"):
   numero in `BREVO_DOI_TEMPLATE_IT`. La versione inglese (`emails/conferma-en.html`, anche lei con il tag `optin`)
   va in `BREVO_DOI_TEMPLATE_EN`.
4. Modello email "**sei già in lista**" con i parametri `{{ params.NOME }}` e `{{ params.LINK }}`:
   numero in `BREVO_REMINDER_TEMPLATE_IT`; la versione inglese (`emails/gia-in-lista-en.html`) in `BREVO_REMINDER_TEMPLATE_EN`.
   Finché i numeri `_EN` sono vuoti, chi si iscrive dalla pagina inglese riceve le email italiane.
   Stato attuale: IT #5 e #6 (mittente ciao@), EN #7 e #8 (mittente hello@).
   `ciao@` e `hello@` ricevono posta tramite Cloudflare Email Routing (inoltro alla Gmail del progetto).
5. Una chiave API (SMTP & API → API keys).

### Cloudflare
1. Turnstile → nuovo widget per `unfoldinvites.com` e `davdicadev.github.io`:
   la **site key** va in `src/config.ts` (`turnstileSiteKey`), la **secret key** nel Worker.
2. Spazio KV: `npx wrangler kv namespace create WAITLIST_KV`, poi l'id in `wrangler.jsonc`.
3. Segreti del Worker (mai nel repository, mai in chat), in **Settings → Runtime variables and secrets**
   (non nelle variabili dei Builds, che il Worker non vede):
   ```bash
   npx wrangler secret put BREVO_API_KEY
   npx wrangler secret put TURNSTILE_SECRET
   npx wrangler secret put HASH_SALT      # una stringa casuale lunga, da non cambiare più
   npx wrangler secret put STATS_KEY      # password lunga per leggere /api/stats
   ```
4. `npm run deploy`, poi l'indirizzo del Worker va in `apiBase` (`src/config.ts`).
   Quando il dominio sarà su Cloudflare si attiva la route `unfoldinvites.com/api/*` in `wrangler.jsonc`.

Per lo staging si usa un secondo Worker (`wrangler deploy --env staging`, da aggiungere) con un'altra lista Brevo,
un altro KV e altri segreti.
