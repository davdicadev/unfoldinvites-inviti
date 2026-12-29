import { NextResponse } from "next/server";
import { libraryUrl } from "@/lib/editor/music";
import { ownInvitation } from "@/lib/guests/server";
import { brandOf, invitationContext } from "@/lib/invitations/context";
import { planOffline } from "@/lib/publish/offline";
import { assetBase, getTemplate, MEDIA_BASE } from "@/lib/templates";
import templateFiles from "../../../../../../public/t/files.json";

const files: Record<string, string[]> = templateFiles;

/** Pagine ed elenco dei file per lo ZIP offline. Solo per un invito proprio e già sbloccato. */
export async function GET(_request: Request, { params }: RouteContext<"/api/inviti/[id]/offline">) {
  const { id } = await params;
  const inv = await ownInvitation(id);
  const template = inv?.unlocked_at ? getTemplate(inv.template_id) : null;
  if (!inv || !template) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const ctx = await invitationContext(id);
  const plan = planOffline({
    template,
    content: inv.content,
    invitationId: id,
    slug: inv.published_slug ?? "invito",
    assetBase: assetBase(template),
    assets: files[template.id] ?? [],
    mediaBase: MEDIA_BASE,
    trackUrl: libraryUrl,
    brand: brandOf(ctx?.studio, !!ctx?.showBrand),
  });
  return NextResponse.json(plan, { headers: { "Cache-Control": "private, no-store" } });
}
