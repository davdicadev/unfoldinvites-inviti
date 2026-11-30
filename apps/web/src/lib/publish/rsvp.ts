import type { InvitationContent } from "@unfold/templates";

export type RsvpConfig = {
  enabled: boolean;
  deadline: string | null;
  days: { id: string; date: string }[];
  maxCompanions: number;
  deleteAfter: string;
};

/** Le risposte si cancellano 90 giorni dopo l'ultimo giorno di festa (decisione del 30 novembre). */
export const RSVP_RETENTION_DAYS = 90;

function lastDay(content: InvitationContent): string {
  return [...content.days].map((d) => d.date).sort().at(-1)!;
}

/** RSVP attivo solo con Complete e con la pagina "Conferma la presenza" accesa. */
export function rsvpEnabled(content: InvitationContent): boolean {
  return (content.tier ?? "complete") === "complete" && content.sections.some((s) => s.type === "rsvp" && s.enabled !== false);
}

export function rsvpConfig(content: InvitationContent): RsvpConfig | null {
  if (!rsvpEnabled(content)) return null;
  const rsvp = (content.rsvp ?? {}) as { deadline?: string; maxCompanions?: number };
  const end = new Date(`${lastDay(content)}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + RSVP_RETENTION_DAYS + 1);
  return {
    enabled: true,
    deadline: typeof rsvp.deadline === "string" && /^\d{4}-\d{2}-\d{2}$/.test(rsvp.deadline) ? rsvp.deadline : null,
    days: content.days.map((d) => ({ id: d.id, date: d.date })),
    maxCompanions: Math.max(0, Math.min(10, rsvp.maxCompanions ?? 4)),
    deleteAfter: end.toISOString(),
  };
}

/** Indirizzo a cui l'invito pubblicato manda le risposte (stesso dominio, Worker). */
export function rsvpEndpoint(invitationId: string): string {
  return `/r/${invitationId}`;
}
