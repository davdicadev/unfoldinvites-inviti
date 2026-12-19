# Piattaforma Unfold (web)

Next.js (App Router, TypeScript). Vive sullo stesso dominio della landing:
Cloudflare instrada `/app` (sposi), `/pro` (planner), `/admin` e `/api` qui; il resto va alla landing.

Specifiche: `../CLAUDE.md`, `../docs/PROGETTO.md`, schermate in `../docs/design/`.

## Comandi

```bash
cd web
npm install
npm run dev        # http://localhost:3000 (porta a /app)
npm run lint
npm run typecheck
npm test           # Vitest
npm run build && npm start
```

## Dove sono le cose

| Cosa | File |
|---|---|
| Design token (stessi nomi della landing) | `src/styles/tokens.css`; classi globali `title`, `eyebrow`, `eyebrow-light`, `text` in `src/app/globals.css` |
| Componenti base | `src/components/ui/` (Button, Field, OtpInput, Segmented, Switch, Card, Stepper, BottomNav, Toast, Icon, Logo) |
| Vetrina dei componenti | `/dev/componenti` (locale e anteprime, non in produzione) |
| Aree | `src/app/app/` (sposi), `src/app/pro/` (planner), `src/app/admin/` |
| API | `src/app/api/` (`/api/health` per i controlli) |
| CSP con nonce per richiesta | `src/proxy.ts`, regole in `src/lib/security/csp.ts` |
| Altri header di sicurezza (HSTS, nosniff, Referrer-Policy, noindex…) | `next.config.ts` |
| CI | `../.github/workflows/web.yml`, scansione `codeql.yml`, aggiornamenti `dependabot.yml` |

Note:
- Nuovi servizi esterni (script, chiamate, immagini) vanno aggiunti alla CSP in `src/lib/security/csp.ts`.
- Niente attributi `style=""` né prop `style` in JSX: la CSP li blocca. Gli stili vanno nei CSS Modules.
- Font self-hosted con `@fontsource` (Playfair Display, Montserrat), come la landing: nessuna chiamata a Google.
- Il colore di errore (`--danger`) è provvisorio: il design non lo prevede.
- Le pagine sono renderizzate a ogni richiesta (serve al nonce): niente prerendering parziale.
- `AGENTS.md` è generato da Next.js: la documentazione della versione installata è in `node_modules/next/dist/docs/`.
