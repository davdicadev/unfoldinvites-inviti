import type { NextRequest } from "next/server";
import { frameResponse, getTemplate, previewHtml } from "@/lib/templates";

/** Demo di un template con i contenuti di esempio (filigrana sempre presente). */
export async function GET(request: NextRequest, { params }: RouteContext<"/frame/demo/[template]">) {
  const { template: id } = await params;
  const template = getTemplate(id);
  if (!template) return frameResponse("Template non trovato", 404);
  const sp = request.nextUrl.searchParams;
  return frameResponse(previewHtml(template, template.demo, { lang: sp.get("lang"), open: sp.get("open") === "1" }));
}
