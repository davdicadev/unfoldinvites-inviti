import type { NextRequest } from "next/server";
import { brandOf } from "@/lib/invitations/context";
import { openReview } from "@/lib/pro/review";
import { frameResponse, getTemplate, previewHtml } from "@/lib/templates";

/** L'invito da approvare, come lo vedranno gli ospiti: chi ha il link non ha bisogno di un account. */
export async function GET(request: NextRequest, { params }: RouteContext<"/frame/approva/[token]">) {
  const { token } = await params;
  const review = await openReview(token);
  const template = review && getTemplate(review.template);
  if (!review || !template) return frameResponse("Link non valido", 404);
  return frameResponse(previewHtml(template, review.content, { lang: request.nextUrl.searchParams.get("lang"), brand: brandOf(review.studio, review.brand), mediaBase: `/frame/approva/${token}/media/` }));
}
