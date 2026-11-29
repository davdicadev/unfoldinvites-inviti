export const STEPS = ["giorni", "pagine", "foto", "musica", "lingue", "link"] as const;
export type Step = (typeof STEPS)[number];

export function isStep(value: string): value is Step {
  return (STEPS as readonly string[]).includes(value);
}
