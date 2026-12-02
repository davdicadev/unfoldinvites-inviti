import { getCurrentUser, isStaff } from "@/lib/auth/session";
import { csvCell } from "@/lib/admin/csv";
import { createClient } from "@/lib/supabase/server";

/** Export dei codici regalo (CSV per Excel). Solo lo staff verificato. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user || !isStaff(user.role) || user.aal !== "aal2") return new Response("Non trovato", { status: 404 });
  const stato = new URL(request.url).searchParams.get("stato");
  const supabase = await createClient();
  let query = supabase.from("gift_codes")
    .select("code, product, note, expires_at, used_at, created_at, invitation:invitations!gift_codes_used_for_fkey(published_slug)")
    .order("created_at", { ascending: false }).limit(5000);
  if (stato === "free") query = query.is("used_at", null);
  if (stato === "used") query = query.not("used_at", "is", null);
  const { data } = await query;
  const header = ["Codice", "Prodotto", "Stato", "Invito", "Usato il", "Scadenza", "Nota", "Creato il"];
  const rows = (data ?? []).map((c) => [
    c.code, c.product,
    c.used_at ? "usato" : c.expires_at && Date.parse(c.expires_at) <= Date.now() ? "scaduto" : "libero",
    (c.invitation as { published_slug: string | null } | null)?.published_slug ?? "",
    c.used_at?.slice(0, 10) ?? "", c.expires_at?.slice(0, 10) ?? "", c.note ?? "", c.created_at.slice(0, 10),
  ]);
  const csv = "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n";
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="codici-regalo-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
