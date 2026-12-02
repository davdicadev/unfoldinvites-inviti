"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { verifyTurnstile } from "@/lib/auth/turnstile";
import { createClient } from "@/lib/supabase/server";

export type ApplyState = {
  ok?: boolean;
  error?: "names" | "email" | "date" | "consent" | "captcha" | "busy" | "generic";
  /** Valori inseriti: dopo un errore il modulo li ripropone. */
  values?: Record<string, string>;
} | undefined;

const optional = <T extends z.ZodType>(s: T) => z.preprocess((v) => (v === "" || v == null ? undefined : v), s.optional());

const schema = z.object({
  names: z.string().trim().min(3).max(120),
  email: z.email().max(254),
  eventDate: optional(z.iso.date()),
  location: optional(z.string().trim().max(120)),
  guests: optional(z.coerce.number().int().min(1).max(2000)),
  template: optional(z.string().regex(/^[a-z0-9-]{2,40}$/)),
  message: optional(z.string().trim().max(2000)),
  consent: z.literal("on"),
});

/** Candidatura per la prova gratuita (MVP): nomi ed email, il resto facoltativo. */
export async function apply(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  const raw = Object.fromEntries(formData);
  const values = Object.fromEntries(["names", "email", "eventDate", "location", "guests", "template", "message"].map((k) => [k, String(raw[k] ?? "").slice(0, 2000)]));
  const fail = (error: NonNullable<ApplyState>["error"]): ApplyState => ({ error, values });
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((i) => i.path[0]);
    if (fields.includes("names")) return fail("names");
    if (fields.includes("email")) return fail("email");
    if (fields.includes("eventDate")) return fail("date");
    if (fields.includes("consent")) return fail("consent");
    return fail("generic");
  }
  const d = parsed.data;
  if (d.eventDate && d.eventDate <= new Date().toISOString().slice(0, 10)) return fail("date");
  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  if (!(await verifyTurnstile(formData.get("cf-turnstile-response")?.toString() ?? null, ip))) return fail("captcha");

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("submit_application", {
    p_names: d.names, p_email: d.email, p_event_date: d.eventDate ?? null, p_location: d.location ?? null,
    p_guests: d.guests ?? null, p_template: d.template ?? null, p_message: d.message ?? null,
  } as never);
  if (error) return fail("generic");
  if (data === "busy") return fail("busy");
  if (data !== "ok") return fail("generic");
  return { ok: true };
}
