"use server";

import { getTranslations } from "next-intl/server";
import { EmailError, escapeHtml, sendEmail } from "@/lib/email/send";
import { getCurrentUser, createClient } from "@/lib/supabase/server";
import { UUID } from "./steps";

export type SendPreviewResult = { ok: true; to: string } | { ok: false; reason: "notFound" | "limit" | "unavailable" | "failed" };

/**
 * "Invia a me" (D4-Anteprima): manda il link dell'anteprima all'indirizzo con cui si è entrati,
 * per aprirla dal telefono. Mai ad altri indirizzi; al massimo 5 invii l'ora (claim_preview_email).
 * Il link porta alla pagina d'anteprima, che chiede l'accesso: l'email da sola non apre nulla.
 */
export async function sendPreviewToMe(id: string): Promise<SendPreviewResult> {
  if (!UUID.test(id)) return { ok: false, reason: "notFound" };
  const user = await getCurrentUser();
  if (!user?.email) return { ok: false, reason: "notFound" };
  const origin = process.env.APP_ORIGIN;
  if (!origin) return { ok: false, reason: "unavailable" };

  const supabase = await createClient();
  const { data: inv } = await supabase.from("invitations").select("content").eq("id", id).maybeSingle();
  if (!inv) return { ok: false, reason: "notFound" };
  const { error } = await supabase.rpc("claim_preview_email", { p_invitation: id });
  if (error) return { ok: false, reason: error.message.includes("email_limit") ? "limit" : "notFound" };

  const couple = ((inv.content as { couple?: { partner1?: string; partner2?: string } }).couple ?? {}) as { partner1?: string; partner2?: string };
  const names = [couple.partner1, couple.partner2].filter(Boolean).join(" & ") || "Unfold";
  const link = new URL(`/app/inviti/${id}/anteprima`, origin).toString();
  const t = await getTranslations("preview.email");
  const lines = [t("hello"), t("body", { names }), link, t("login"), t("signoff")];

  try {
    await sendEmail({
      to: user.email,
      subject: t("subject", { names }),
      text: lines.join("\n\n"),
      html: `<!doctype html><html><body style="margin:0;padding:24px;background:#FAF7F2;font-family:Montserrat,Arial,sans-serif;color:#2A2622">
<div style="max-width:480px;margin:0 auto;padding:28px;background:#FFFFFF;border:1px solid #EDE8E1;border-radius:22px">
<p style="margin:0 0 16px;font-size:15px;line-height:1.6">${escapeHtml(t("hello"))}</p>
<p style="margin:0 0 22px;font-size:15px;line-height:1.6">${escapeHtml(t("body", { names }))}</p>
<p style="margin:0 0 22px"><a href="${escapeHtml(link)}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:#4F6B5A;color:#FFFFFF;font-weight:600;text-decoration:none">${escapeHtml(t("button"))}</a></p>
<p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#7A7068">${escapeHtml(t("login"))}</p>
<p style="margin:0;font-size:13px;line-height:1.6;color:#7A7068">${escapeHtml(t("signoff"))}</p>
</div></body></html>`,
    });
  } catch (e) {
    return { ok: false, reason: e instanceof EmailError ? e.code : "failed" };
  }
  return { ok: true, to: user.email };
}
