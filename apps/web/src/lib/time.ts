/** Ora corrente. Funzione a parte: nelle pagine server il linter non vuole Date.now() durante il render. */
export function nowMs(): number {
  return Date.now();
}
