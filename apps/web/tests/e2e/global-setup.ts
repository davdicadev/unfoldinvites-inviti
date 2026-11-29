import { execSync } from "node:child_process";
import path from "node:path";

/**
 * Ogni giro di test parte da un database pulito: seed di nuovo, nessun fattore 2FA
 * registrato, nessun limite "un codice ogni 60 secondi" ancora attivo.
 */
export default function globalSetup() {
  if (process.env.E2E_SKIP_DB_RESET) return;
  execSync("npx supabase db reset", { cwd: path.resolve(__dirname, "../../../.."), stdio: "inherit" });
}
