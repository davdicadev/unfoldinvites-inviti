# Fase 1 · Fondamenta

## Cosa c'è

- **Repository:** monorepo npm (`apps/web`, `supabase`). Il prototipo dell'invito è in `prototipi/invito-vetrina`.
- **App:** Next.js 16.4 (App Router, TypeScript strict), next-intl 4. Italiano senza prefisso, le altre lingue con prefisso (`/en/…`). Le lingue attive si scelgono con `NEXT_PUBLIC_SITE_LOCALES` (in produzione solo `it`). Predisposte 8 lingue, con l'arabo da destra a sinistra.
- **Accesso clienti:** email, poi codice di 6 cifre (Supabase Auth).
  - Il codice vale 10 minuti; se ne può chiedere uno nuovo ogni 60 secondi.
  - Limiti per IP sui tentativi (Supabase).
  - Sessioni di 24 ore al massimo, con 8 ore di inattività.
  - Turnstile pronto: in produzione senza chiave rifiuta, in locale si salta.
- **Ruoli:** cliente, collaboratore, admin.
  - Il ruolo cambia solo con `admin_set_role()`: da un admin verificato, mai su se stesso, sempre nel registro.
- **Backoffice:** verifica in due passaggi obbligatoria (TOTP).
  - La regola è nel database: senza sessione `aal2` lo staff non vede i dati degli altri.
  - Ogni accesso finisce nel registro.
- **Database:** tutte le tabelle del modello iniziale, con RLS su ognuna e permessi colonna per colonna.
  - Il cliente non può pubblicare da solo, non può cambiare versione dopo la pubblicazione, cambia busta solo nei primi 7 giorni e non usa gli slug riservati.
  - Il registro (`audit_log`) è in sola aggiunta.
- **Sicurezza HTTP:** CSP con nonce a ogni richiesta (niente `unsafe-inline`), HSTS, X-Content-Type-Options, Referrer-Policy, X-Frame-Options, Permissions-Policy.
- **Test:**
  - 33 test del database (pgTAP);
  - 43 test unitari (Vitest);
  - 12 test end-to-end su telefono (Playwright): login, codice sbagliato, redirect sicuri, uscita, backoffice con 2FA, header, CSP, inglese.
- **CI:** lint, tipi, test unitari, `npm audit`, build, test del database, end-to-end, CodeQL, Dependabot.

## Scelte da confermare

1. **Passkey:** per lo staff c'è il TOTP (app di autenticazione). Le passkey si possono aggiungere più avanti come secondo metodo.
2. **`cacheComponents` di Next.js disattivato:** la CSP con nonce richiede pagine generate a ogni richiesta.

## Rimandato alle fasi successive

- Pubblicazione con codice regalo (fase 3).
- Invio delle candidature dal sito (serve la chiave di servizio lato server più Turnstile).
- Turnstile reale: servono le chiavi dal pannello Cloudflare.
- Email vere con Resend in staging e produzione (account da creare).
- Ambienti di staging e produzione: account Supabase e Vercel da creare.
