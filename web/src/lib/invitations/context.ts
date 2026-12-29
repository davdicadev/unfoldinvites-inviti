import "server-only";
import type { Brand } from "@unfold/templates";
import { cache } from "react";
import { UUID } from "@/lib/editor/steps";
import { createClient } from "@/lib/supabase/server";
import { supabaseEnv } from "@/lib/supabase/env";

export type InvitationRole = "owner" | "studio" | "studio_view" | "couple" | "couple_view" | "admin";
export type StudioBrand = { id: string; name: string; email: string; signature: string | null; logo: string | null; website: string | null };
export type InvitationContext = { role: InvitationRole; studio: StudioBrand | null; showBrand: boolean; repliesTo: "both" | "studio"; notify: boolean; couple: string | null; /** I contenuti sono cambiati dopo l'approvazione degli sposi. */ changed: boolean };

/** Che ruolo ha chi è entrato su un invito e lo studio che lo ha preparato (null: non lo può vedere). */
export const invitationContext = cache(async (id: string): Promise<InvitationContext | null> => {
  if (!UUID.test(id)) return null;
  const { data } = await (await createClient()).rpc("invitation_context", { p_invitation: id });
  return data as unknown as InvitationContext | null;
});

/** Può cambiare i contenuti (gli altri vedono soltanto). */
export const canEdit = (role: InvitationRole) => role === "owner" || role === "studio" || role === "couple";
export const isStudio = (role: InvitationRole) => role === "studio" || role === "studio_view";
/** Pagina da cui si gestisce l'invito, e a cui si torna. */
export const homeOf = (ctx: InvitationContext | null, id: string) => (ctx && isStudio(ctx.role) ? `/pro/matrimoni/${id}` : "/app");

export const logoUrl = (path: string) => `${supabaseEnv().url}/storage/v1/object/public/studio-logos/${path}`;

/** Marchio da mostrare nell'invito, con il logo servito da `logo` (di norma lo storage pubblico). */
export function brandOf(studio: Omit<StudioBrand, "id" | "email"> | null | undefined, show: boolean, logo: (path: string) => string = logoUrl): Brand | null {
  if (!studio || !show) return null;
  return { name: studio.name, line: studio.signature, logo: studio.logo && logo(studio.logo), href: studio.website };
}
