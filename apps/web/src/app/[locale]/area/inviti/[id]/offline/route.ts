import { buildOfflineZip } from "@/lib/publish/offline";
import { loadInvitation } from "@/lib/wizard/server";

/** Download della versione offline: solo per il proprietario (RLS), sempre disponibile. */
export async function GET(_req: Request, { params }: RouteContext<"/[locale]/area/inviti/[id]/offline">) {
  const { id } = await params;
  const inv = await loadInvitation(id);
  if (!inv) return new Response("Invito non trovato", { status: 404 });
  const zip = await buildOfflineZip({ template: inv.template, content: inv.content });
  const name = `invito-${inv.content.couple.partner1}-${inv.content.couple.partner2}`
    .normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return new Response(new Blob([zip as BlobPart]), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${name || "invito"}.zip"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
