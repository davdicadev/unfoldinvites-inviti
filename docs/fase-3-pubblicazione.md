# Fase 3 · Pubblicazione

## Come funziona

1. **Controllo dei contenuti.** Se mancano informazioni obbligatorie o il link, la pagina "Pubblicate" mostra cosa manca e porta al passo giusto del wizard. Se restano testi o foto d'esempio, mostra l'elenco con "Pubblica comunque".
2. **Controllo del codice regalo.** Il codice non viene consumato. Gli errori vengono contati: al massimo 10 all'ora per utente, poi anche il codice giusto è bloccato per un'ora.
3. **Caricamento dei file su R2, ancora non visibili:**
   - una pagina per lingua;
   - la pagina di chiusura;
   - le foto, copiate dallo storage privato;
   - il brano, copiato dalla libreria;
   - i file del template, una volta per versione.
4. **Pubblicazione nel database, in un'unica operazione atomica.** Il codice viene usato e legato all'invito; si registrano stato, link e scadenza, più una voce nel registro.
5. **Attivazione.** Il Worker rende online il link e trasforma i vecchi link in rimandi al nuovo.

**Ripubblicare** non richiede codice. Se il link è cambiato, il cambio viene contato (massimo 5) e il vecchio link rimanda al nuovo.

## Il Worker (`workers/invites`)

- Serve `unfoldinvites.com/<link>` da R2 e non dipende da Supabase né da Vercel.
- Il resto del dominio (sito, area clienti, backoffice) va alla piattaforma; se la piattaforma è giù risponde 502, ma gli inviti restano online.
- Ogni invito ha `noindex`, una CSP propria e nessun iframe esterno.
- **PIN facoltativo:**
  - nel Worker arriva solo l'hash PBKDF2;
  - dopo il PIN giusto un cookie firmato apre l'invito;
  - cambiando PIN, i vecchi cookie non valgono più;
  - anche le foto sono protette dal PIN.
- **Scadenza:** dopo 12 mesi dall'ultimo giorno si vede la pagina di chiusura. Ogni notte la pulizia cancella da R2 invito e foto degli inviti scaduti.
- **API interna** per pubblicare, protetta da un segreto condiviso (`PUBLISH_SECRET`). Accetta solo chiavi ammesse e impedisce che un link passi a un altro invito.

## Versione offline

- Lo ZIP si scarica dall'area cliente e dalla pagina "È online": è la stessa pagina pubblicata, con percorsi relativi.
- Il codice del template è riunito in un solo file, perché i browser non caricano i moduli da file locale.
- Un test la apre da file con la rete bloccata del tutto.

## Codici regalo nel backoffice

- `/admin/codici`: l'admin con verifica in due passaggi genera da 1 a 200 codici alla volta, con prodotto, scadenza facoltativa e nota.
- I codici non usano caratteri che si confondono (0/O, 1/I/L).
- Ogni creazione finisce nel registro. I collaboratori vedono i codici ma non li creano.

## Test

| Gruppo | Numero |
|---|---|
| Worker | 14 |
| Template | 38 |
| Unitari dell'app | 52 |
| Database (pgTAP) | 62 |
| End-to-end | 29 |

Gli end-to-end coprono, tra l'altro:
- pubblicazione con codice;
- codice sbagliato e codice già usato;
- invito online in due lingue;
- ripubblicazione con cambio di link e rimando;
- PIN;
- "Acquista";
- generazione dei codici dall'admin;
- versione offline da file senza rete.

## In locale

```bash
bash scripts/locale-up.sh   # Docker e Supabase
npm run env:local           # chiavi locali (anche i segreti tra piattaforma e Worker)
npm run worker              # Worker su http://localhost:8787 (R2 emulato in .wrangler-state)
npm run dev                 # piattaforma su http://localhost:3000
```

Gli inviti pubblicati si aprono su `http://localhost:8787/<link>`. Codici di prova liberi: `UNF-3HD8-PL2C`, `UNF-9TRB-6MKD`, `UNF-TEST-0003`, `UNF-TEST-0004`.

## Per andare online (staging)

1. **Cloudflare:**
   - dominio con i nameserver di Cloudflare;
   - R2 attivato;
   - due bucket: `unfold-sites-staging` e `unfold-sites`;
   - segreti del Worker con `wrangler secret put PUBLISH_SECRET` e `PIN_SECRET`;
   - route `unfoldinvites.com/*` verso il Worker.
2. **Vercel e Supabase:** progetti di staging, con `INVITES_API_URL`, `NEXT_PUBLIC_INVITES_BASE_URL` e `PUBLISH_SECRET` nelle variabili di Vercel.
3. **Email di promemoria a un mese dalla scadenza:** con Resend, quando ci sarà l'account.

## Rimandato

- Rimozione di un invito pubblicato dall'area cliente: la funzione nel Worker esiste già.
- Anteprima per WhatsApp con immagine (og:image) generata per ogni invito.
- RSVP (fase 4): oggi il modulo nell'invito è simulato.
