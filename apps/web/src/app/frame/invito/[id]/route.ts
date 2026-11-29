import type { NextRequest } from "next/server";
import type { InvitationContent } from "@unfold/templates";
import { frameResponse, getTemplate, previewHtml } from "@/lib/templates";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Anteprima di un invito, con filigrana. Solo il proprietario (o lo staff verificato) la vede: lo decide la RLS. */
export async function GET(request: NextRequest, { params }: RouteContext<"/frame/invito/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) return frameResponse("Invito non trovato", 404);

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return frameResponse("Accesso richiesto", 401);

  const { data: inv } = await supabase.from("invitations").select("template_id, tier, content").eq("id", id).maybeSingle();
  const template = inv ? getTemplate(inv.template_id) : null;
  if (!inv || !template) return frameResponse("Invito non trovato", 404);

  const content = { ...(inv.content as unknown as InvitationContent), tier: inv.tier ?? undefined };
  const sp = request.nextUrl.searchParams;
  return frameResponse(previewHtml(template, content, { lang: sp.get("lang") ?? undefined, open: sp.get("open") === "1" }));
}
