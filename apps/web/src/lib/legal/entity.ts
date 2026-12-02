
/**
 * Titolare del trattamento, dalle variabili d'ambiente (decisione del 2 dicembre:
 * campi da completare). In produzione il sito non parte se mancano: vedi checkLegalEntity.
 */
export type LegalEntity = { name: string | null; address: string | null; vat: string | null; email: string | null };

export const LEGAL_KEYS = ["LEGAL_NAME", "LEGAL_ADDRESS", "LEGAL_VAT", "LEGAL_EMAIL"] as const;

export function legalEntity(env: Record<string, string | undefined> = process.env): LegalEntity {
  const v = (k: (typeof LEGAL_KEYS)[number]) => env[k]?.trim() || null;
  return { name: v("LEGAL_NAME"), address: v("LEGAL_ADDRESS"), vat: v("LEGAL_VAT"), email: v("LEGAL_EMAIL") };
}

/** Le variabili che mancano: in produzione devono essere zero. */
export function missingLegalKeys(env: Record<string, string | undefined> = process.env): string[] {
  return LEGAL_KEYS.filter((k) => !env[k]?.trim());
}
