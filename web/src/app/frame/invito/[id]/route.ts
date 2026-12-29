import type { InvitationContent } from "@unfold/templates";
import type { NextRequest } from "next/server";
import { brandOf, invitationContext } from "@/lib/invitations/context";
import { createClient } from "@/lib/supabase/server";
import { frameResponse, getTemplate, previewHtml } from "@/lib/templates";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Anteprima di un invito con filigrana: solo per chi può leggerlo (RLS). */
export async function GET(request: NextRequest, { params }: RouteContext<"/frame/invito/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) return frameResponse("Invito non trovato", 404);
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return frameResponse("Accesso richiesto", 401);

  const { data } = await supabase.from("invitations").select("template_id, content").eq("id", id).maybeSingle();
  const template = data ? getTemplate(data.template_id) : null;
  if (!data || !template) return frameResponse("Invito non trovato", 404);

  const ctx = await invitationContext(id);
  const sp = request.nextUrl.searchParams;
  return frameResponse(previewHtml(template, data.content as unknown as InvitationContent, { lang: sp.get("lang"), open: sp.get("open") === "1", brand: brandOf(ctx?.studio, !!ctx?.showBrand) }));
}
