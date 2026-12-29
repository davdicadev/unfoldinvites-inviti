"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { actionEmail } from "@/lib/email/action-email";
import { sendEmail } from "@/lib/email/send";
import { coupleNames } from "@/lib/invitations/notice";
import { createClient } from "@/lib/supabase/server";
import { openReview } from "./review";

export type ReviewResult = { ok: true } | { ok: false; error: "expired" | "closed" | "limit" | "generic" };

async function tellStudio(to: string, kind: "comment" | "approved", invitation: string, names: string) {
  const t = await getTranslations({ locale: "it", namespace: "pro.email" });
  const origin = process.env.APP_ORIGIN ?? "https://unfoldinvites.com";
  await sendEmail(actionEmail({ to, lang: "it", title: t(`${kind}Title`, { names }), body: [t(`${kind}Body`)], cta: t(`${kind}Cta`), url: `${origin}/pro/matrimoni/${invitation}` })).catch(() => console.error("Avviso allo studio non inviato"));
}

/** Commento degli sposi su un punto dell'invito: senza account, il segreto è il link. */
export async function commentReview(token: string, section: string, body: string, author: string): Promise<ReviewResult> {
  const review = await openReview(token);
  if (!review) return { ok: false, error: "expired" };
  if (typeof body !== "string" || !body.trim()) return { ok: false, error: "generic" };
  const { data, error } = await (await createClient()).rpc("review_comment", { p_token: token, p_section: String(section), p_body: body, p_author: String(author ?? "") });
  if (error) return { ok: false, error: error.message === "review_closed" ? "closed" : error.message === "review_limit" ? "limit" : "generic" };
  if (data) await tellStudio(data, "comment", review.invitation, coupleNames(review.content));
  revalidatePath(`/app/approva/${token}`);
  return { ok: true };
}

/** "È perfetto, approviamo": vale una volta. Poi lo studio pubblica. */
export async function approveReview(token: string): Promise<ReviewResult> {
  const review = await openReview(token);
  if (!review) return { ok: false, error: "expired" };
  const { data, error } = await (await createClient()).rpc("review_approve", { p_token: token });
  if (error) return { ok: false, error: "generic" };
  if (data) await tellStudio(data, "approved", review.invitation, coupleNames(review.content));
  revalidatePath(`/app/approva/${token}`);
  return { ok: true };
}
