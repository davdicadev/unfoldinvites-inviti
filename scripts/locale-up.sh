#!/bin/bash
# Avvia Docker (se serve) e Supabase in locale, con i servizi usati dalla piattaforma.
# Uso: bash scripts/locale-up.sh
cd "$(dirname "$0")/.."
docker info >/dev/null 2>&1 || { (nohup dockerd > /tmp/dockerd.log 2>&1 &); for i in $(seq 1 40); do docker info >/dev/null 2>&1 && break; sleep 1; done; }
for t in 1 2 3; do
  out=$(timeout 400 npx supabase start -x realtime,imgproxy,edge-runtime,logflare,vector,supavisor,studio,postgres-meta 2>&1 | tail -1)
  echo "$out" | grep -q '"API_URL"' && { echo supabase ok; break; }
  sleep 5
done
