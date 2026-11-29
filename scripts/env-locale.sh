#!/usr/bin/env bash
# Crea apps/web/.env.local con le chiavi del Supabase locale (mai committato).
# Uso: npm run db:start && npm run env:local
set -euo pipefail
cd "$(dirname "$0")/.."
eval "$(npx supabase status -o env 2>/dev/null | grep -E '^(API_URL|PUBLISHABLE_KEY|MAILPIT_URL)=')"
cat > apps/web/.env.local <<ENV
# Generato da scripts/env-locale.sh: Supabase in locale, nessun dato reale.
NEXT_PUBLIC_SUPABASE_URL=${API_URL}
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${PUBLISHABLE_KEY}
MAILPIT_URL=${MAILPIT_URL}
# Lingue attive del sito (l'italiano c'è sempre). In locale anche l'inglese, per provarlo.
NEXT_PUBLIC_SITE_LOCALES=it,en
# Ambiente locale: senza chiavi Turnstile la verifica anti-bot viene saltata.
UNFOLD_ENV=local
ENV
echo "Scritto apps/web/.env.local"
