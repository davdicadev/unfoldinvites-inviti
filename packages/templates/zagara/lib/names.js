// Nomi lunghi: oltre 10 caratteri il Bodoni corsivo parte da un corpo più piccolo
// (lo schema ammette fino a 18 caratteri per nome), su copertina, busta, Pop-Up e chiusure.
// Nel browser madreperla/lib/fit.js rifinisce la misura parola per parola sugli elementi
// .names__one e .names__two; la pagina ricordo, che non ha script, ha la sua soglia in core/document.js.

export const LONG_NAME = 10;

/** Vero se almeno uno dei due nomi supera LONG_NAME caratteri. */
export function longNames(couple) {
  return [couple?.partner1, couple?.partner2].some((n) => String(n ?? '').trim().length > LONG_NAME);
}
