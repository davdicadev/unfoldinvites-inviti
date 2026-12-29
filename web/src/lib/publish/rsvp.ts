import { mainDay, isSimpleRsvp, SIMPLE_RSVP_PEOPLE } from "@unfold/templates/client";
import type { InvitationContent } from "@unfold/templates";

/**
 * Come il Worker degli inviti accetta le risposte (r/<invito>.json su R2, workers/inviti/src/rsvp.js).
 * Sta su R2 e non in Supabase: l'RSVP deve funzionare anche con la piattaforma spenta.
 */
export type RsvpConfig =
  | { enabled: false }
  | { enabled: true; mode: "simple" | "full"; days: string[]; deadline: string | null; maxCompanions: number; lastDay: string; deleteAfter: string; timeZone: string };

/** Le risposte si cancellano 90 giorni dopo l'ultimo giorno di festa (lo dice il modulo agli ospiti). */
const KEEP_DAYS = 90;

export const rsvpEndpoint = (invitationId: string) => `/_r/${invitationId}`;

/** Ultimo giorno di festa e data in cui si cancellano risposte e link personali. */
export function keepUntil(content: InvitationContent): { lastDay: string; deleteAfter: string } | null {
  const lastDay = ((content as { days?: Array<{ date?: string }> }).days ?? []).map((d) => d.date ?? "").sort().pop();
  if (!lastDay) return null;
  return { lastDay, deleteAfter: new Date(Date.parse(`${lastDay}T00:00:00Z`) + KEEP_DAYS * 86_400_000).toISOString().slice(0, 10) };
}

export function rsvpConfig(content: InvitationContent): RsvpConfig {
  const c = content as InvitationContent & {
    tier?: string;
    days?: Array<{ id: string; date?: string }>;
    rsvp?: { deadline?: string; maxCompanions?: number } | null;
    meta?: { timeZone?: string };
    sections?: Array<{ type: string; enabled?: boolean }>;
  };
  const keep = keepUntil(content);
  const on = c.sections?.some((s) => s.type === "rsvp" && s.enabled !== false);
  if (!on || !keep) return { enabled: false };
  // Essential: una risposta per tutta la festa, sul grande giorno, senza i campi del Complete.
  const simple = isSimpleRsvp(c);
  return {
    enabled: true,
    mode: simple ? "simple" : "full",
    days: simple ? [mainDay(content)!.id] : c.days!.map((d) => d.id),
    deadline: c.rsvp?.deadline ?? null,
    maxCompanions: simple ? SIMPLE_RSVP_PEOPLE - 1 : (c.rsvp?.maxCompanions ?? 4),
    ...keep,
    timeZone: c.meta?.timeZone ?? "Europe/Rome",
  };
}
