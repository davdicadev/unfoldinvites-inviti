# Piattaforma Unfold (web)

Next.js (App Router, TypeScript). Vive sullo stesso dominio della landing:
Cloudflare instrada `/app` (sposi), `/pro` (planner), `/admin` e `/api` qui; il resto va alla landing.

Specifiche: `../CLAUDE.md`, `../docs/PROGETTO.md`, schermate in `../docs/design/`.

## Comandi

```bash
npm install        # dalla radice del repository: workspace web + packages/templates
cd web
cp .env.example .env.local   # valori per Supabase in locale
npm run dev        # http://localhost:3000 (porta a /app)
npm run lint
npm run typecheck
npm test           # Vitest (unitari)
npm test -w packages/templates   # dalla radice: test dei template
npm run templates:sync   # copia gli asset dei template in public/t (parte da sé prima di dev e build)
npm run test:e2e   # end-to-end (accesso, Si comincia): servono db:start e l'app avviata su :3000
npm run build && npm start

# Database locale (serve Docker)
npm run db:start   # avvia Supabase in locale (API 54321, Studio 54323, email di prova Mailpit 54324)
npm run db:reset   # ricrea il database: migrazioni + dati finti (supabase/seed.sql)
npm run db:test    # test dei permessi (RLS) con pgTAP
npm run db:types   # rigenera i tipi TypeScript dopo una migrazione
npm run db:stop
```

## Dove sono le cose

| Cosa | File |
|---|---|
| Design token (stessi nomi della landing) | `src/styles/tokens.css`; classi globali `title`, `eyebrow`, `eyebrow-light`, `text` in `src/app/globals.css` |
| Componenti base | `src/components/ui/` (Button, Field, OtpInput, Segmented, Switch, Card, Stepper, BottomNav, Toast, Icon, Logo) |
| Vetrina dei componenti | `/dev/componenti` (locale e anteprime, non in produzione) |
| Schema, ruoli e RLS | `supabase/migrations/` (base, invitations, launch) |
| Dati finti (utenti, studio, inviti, ospiti) | `supabase/seed.sql` (email `@unfold.test`) |
| Test dei permessi | `supabase/tests/database/rls.test.sql` |
| Configurazione auth (OTP 6 cifre, 10 min, rinvio 30 s, TOTP) | `supabase/config.jsonc`, email in `supabase/templates/otp.html` |
| Si comincia (D4-Inizia) e nuova bozza | `src/app/app/inizia/`, logica in `src/lib/invitations/` (`start.ts` server, `start-rules.ts` anche nel browser) |
| Editor a 6 passi (D4-Editor) | `src/app/app/inviti/[id]/modifica/`, componenti in `src/components/editor/` (EditorContext: salvataggio automatico; SchemaFields: campi dallo schema; StepDays, StepSections), server in `src/lib/editor/` |
| Schermata della versione Complete | `src/components/editor/UpgradeScreen.tsx` |
| Template degli inviti (schema, HTML, effetti) | `../packages/templates/` (vedi il suo README) |
| Asset dei template serviti al browser | `public/t/<id>/<impronta>/`, generati da `scripts/sync-templates.mjs` (non nel repository) |
| Anteprima di un template con i dati d'esempio | `/frame/demo/<id>` (es. `/frame/demo/madreperla?open=1&lang=en`), CSP propria in `src/lib/templates/` |
| Tipi del database | `src/lib/supabase/database.types.ts` (generato) |
| Lingue (IT/EN, `?lang=en` memorizzato nel cookie, niente `/en/`) | `src/i18n/`, testi in `messages/it.json` e `messages/en.json` |
| Accesso con codice OTP (D4-Accesso) | `src/app/app/accesso/`, `src/components/auth/` |
| Sessione e protezione di `/app`, `/pro`, `/admin` | `src/proxy.ts`, `src/lib/supabase/` |
| Test end-to-end | `tests/e2e/` (codice letto da Mailpit) |
| Aree | `src/app/app/` (sposi), `src/app/pro/` (planner), `src/app/admin/` |
| API | `src/app/api/` (`/api/health` per i controlli) |
| CSP con nonce per richiesta | `src/proxy.ts`, regole in `src/lib/security/csp.ts` |
| Altri header di sicurezza (HSTS, nosniff, Referrer-Policy, noindex…) | `next.config.ts` |
| CI | `../.github/workflows/web.yml`, scansione `codeql.yml`, aggiornamenti `dependabot.yml` |

Regole dei permessi (RLS):
- Gli sposi vedono solo i loro inviti; un planner solo quelli del suo studio (owner ed editor modificano, viewer legge);
  gli sposi collegati a un invito del planner lo leggono e commentano (in modalità "edit" lo modificano).
- Dal client si creano solo bozze e si modificano solo i contenuti: stato, livello, pubblicazione e PIN passano dal server.
- Per dare il ruolo admin (SQL Editor di Supabase, dopo un primo accesso da `/app`):
  `update public.profiles set role = 'admin' where id = (select id from auth.users where email = '<email>');`
  Poi si entra da `/admin/accesso` e si collega l'app di verifica.
- L'admin vede i dati solo con sessione a due fattori (aal2) e non vede mai gli ospiti. Le risposte RSVP non sono in Supabase (D1).
- Stato, crediti e codice partner degli studi li cambia solo l'admin. `audit_log` è solo in aggiunta.

Accesso in locale: chiedere il codice con un'email di `supabase/seed.sql` (o una qualsiasi) e leggerlo in Mailpit,
http://127.0.0.1:54324. Le chiamate di invio e verifica del codice partono dal browser, così i limiti di frequenza di
Supabase valgono per l'IP di chi prova.

Da fare prima dello staging: Turnstile sull'invio del codice (captcha di Supabase), SMTP di Brevo per le email (deciso),
uscita dell'admin dopo 8 ore: fatta con il backoffice.

Note:
- Nuovi servizi esterni (script, chiamate, immagini) vanno aggiunti alla CSP in `src/lib/security/csp.ts`.
- Niente attributi `style=""` né prop `style` in JSX: la CSP li blocca. Gli stili vanno nei CSS Modules.
- Font self-hosted con `@fontsource` (Playfair Display, Montserrat), come la landing: nessuna chiamata a Google.
- Il colore di errore (`--danger`, rosso mattone) non è nel design: approvato a parte (vedi `docs/DECISIONI.md`).
- Le pagine sono renderizzate a ogni richiesta (serve al nonce): niente prerendering parziale.
- `AGENTS.md` è generato da Next.js: la documentazione della versione installata è in `node_modules/next/dist/docs/`.
