// I passi dell'editor (D4-Editor), nell'ordine. Le foto si scelgono dentro le sezioni
// (osservazioni del 27/12/2026): il vecchio passo "foto" rimanda a "sezioni".
export const STEPS = ["giorni", "sezioni", "musica", "lingue", "link"] as const;
export type Step = (typeof STEPS)[number];

export function isStep(value: string): value is Step {
  return (STEPS as readonly string[]).includes(value);
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Traduzioni automatiche incluse dopo l'acquisto (decisione del 19/12/2026). */
export const AUTO_TRANSLATION_LIMIT = 10;
