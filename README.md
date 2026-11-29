# Unfold

Inviti di matrimonio digitali (unfoldinvites.com). Le regole del progetto sono in [CLAUDE.md](CLAUDE.md).

## Struttura

| Cartella | Cosa contiene |
|---|---|
| `apps/web` | Sito, accesso, area cliente e backoffice: Next.js 16 (App Router, TypeScript), next-intl |
| `supabase` | Configurazione locale, migrazioni, regole di accesso (RLS), dati finti, test del database |
| `packages/templates` | I template degli inviti: schema dei contenuti, composizione HTML, comportamenti nel browser (Madreperla è il primo) |
| `scripts` | Utilità: chiavi locali (`env-locale.sh`), contenuti degli inviti di prova (`seed-invitations.mjs`) |

## Avvio in locale

Servono Node 22 e Docker.

```bash
npm install
npm run db:start      # Supabase in locale (database, accesso, Mailpit)
npm run env:local     # scrive apps/web/.env.local con le chiavi locali
npm run dev           # http://localhost:3000
```

Le email non escono: si leggono in Mailpit su http://localhost:54324.

Percorsi utili: `/catalogo` (buste e demo), `/area` (i vostri inviti), `/area/inviti/<id>/modifica/giorni` (wizard), `/area/inviti/<id>/anteprima`.

Utenti di prova (si entra con email e codice):

| Email | Ruolo |
|---|---|
| `admin@unfold.test` | admin (al primo accesso a /admin configura l'app di autenticazione) |
| `collaboratrice@unfold.test` | collaboratrice |
| `giulia.marco@esempio.test` | cliente con un invito pubblicato |
| `anna.luca@esempio.test` | cliente con una bozza |

## Controlli

```bash
npm run lint
npm run typecheck
npm test              # test unitari (Vitest)
npm run db:test       # permessi del database (pgTAP)
npm run test:e2e      # login, backoffice, sicurezza (Playwright; azzera il database locale)
```

La CI su GitHub lancia gli stessi controlli, più `npm audit` e la scansione CodeQL.
