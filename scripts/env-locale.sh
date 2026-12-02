#!/usr/bin/env bash
# Crea apps/web/.env.local e workers/invites/.dev.vars con le chiavi locali (mai committati).
# Uso: npm run db:start && npm run env:local
set -euo pipefail
cd "$(dirname "$0")/.."
eval "$(npx supabase status -o env 2>/dev/null | grep -E '^(API_URL|PUBLISH_KEY|PUBLISHABLE_KEY|SECRET_KEY|MAILPIT_URL)=')"

# Segreti tra piattaforma e Worker: si generano una volta e si tengono.
secret() { grep -s "^$1=" workers/invites/.dev.vars | cut -d= -f2- || true; }
PUBLISH_SECRET="$(secret PUBLISH_SECRET)"; PUBLISH_SECRET="${PUBLISH_SECRET:-$(openssl rand -hex 32)}"
PIN_SECRET="$(secret PIN_SECRET)"; PIN_SECRET="${PIN_SECRET:-$(openssl rand -hex 32)}"
CRON_SECRET="$(grep -s "^CRON_SECRET=" apps/web/.env.local | cut -d= -f2- || true)"; CRON_SECRET="${CRON_SECRET:-$(openssl rand -hex 32)}"

cat > apps/web/.env.local <<ENV
# Generato da scripts/env-locale.sh: Supabase e Worker in locale, nessun dato reale.
NEXT_PUBLIC_SUPABASE_URL=${API_URL}
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${PUBLISHABLE_KEY}
MAILPIT_URL=${MAILPIT_URL}
# Lingue attive del sito (l'italiano c'è sempre). In locale anche l'inglese, per provarlo.
NEXT_PUBLIC_SITE_LOCALES=it,en
# Ambiente locale: senza chiavi Turnstile la verifica anti-bot viene saltata.
UNFOLD_ENV=local
# Worker degli inviti (npm run dev -w workers/invites): pubblicazione e indirizzo pubblico.
INVITES_API_URL=http://localhost:8787
NEXT_PUBLIC_INVITES_BASE_URL=http://localhost:8787
PUBLISH_SECRET=${PUBLISH_SECRET}
# Chiave di servizio (solo server): pulizia notturna, export ed eliminazione dell'account.
SUPABASE_SECRET_KEY=${SECRET_KEY}
# Pulizia notturna (/api/cron/pulizia): in produzione la chiama Vercel Cron con questo segreto.
CRON_SECRET=${CRON_SECRET}
# Indirizzo del sito per i link nelle email della pulizia notturna.
SITE_URL=http://localhost:3000
ENV

cat > workers/invites/.dev.vars <<ENV
PUBLISH_SECRET=${PUBLISH_SECRET}
PIN_SECRET=${PIN_SECRET}
ENV
echo "Scritti apps/web/.env.local e workers/invites/.dev.vars"
