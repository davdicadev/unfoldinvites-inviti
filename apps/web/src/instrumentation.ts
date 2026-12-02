/**
 * Controlli all'avvio del server.
 * In produzione (UNFOLD_ENV=production) il sito non parte se mancano i dati del titolare
 * del trattamento: la privacy policy non può uscire con i segnaposto.
 */
export async function register() {
  if (process.env.UNFOLD_ENV !== "production") return;
  const { missingLegalKeys } = await import("./lib/legal/entity");
  const missing = missingLegalKeys();
  if (missing.length) {
    throw new Error(`Privacy policy incompleta: mancano ${missing.join(", ")}. Impostateli prima di andare in produzione.`);
  }
}
