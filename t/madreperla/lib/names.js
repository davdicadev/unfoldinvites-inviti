// Nomi lunghi: oltre 12 caratteri la calligrafia parte da un corpo più piccolo
// (lo schema ammette fino a 18 caratteri per nome). Nel browser lib/fit.js rifinisce
// la misura parola per parola; la pagina ricordo, che non ha script, si affida solo a questo.

export const LONG_NAME = 12;

/** Vero se almeno uno dei due nomi supera LONG_NAME caratteri. */
export function longNames(couple) {
  return [couple?.partner1, couple?.partner2].some((n) => String(n ?? '').trim().length > LONG_NAME);
}
