import { timingSafeEqual } from "node:crypto";
import { runCleanup } from "@/lib/privacy/cleanup";

export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const got = request.headers.get("authorization") ?? "";
  if (!secret || secret.length < 32) return false;
  const want = Buffer.from(`Bearer ${secret}`);
  const have = Buffer.from(got);
  return have.length === want.length && timingSafeEqual(have, want);
}

/** Pulizia notturna dei dati (Vercel Cron, ogni notte). Protetta da CRON_SECRET. */
export async function GET(request: Request) {
  if (!authorized(request)) return new Response("Non autorizzato", { status: 401 });
  const report = await runCleanup();
  console.info("[pulizia]", JSON.stringify(report));
  return Response.json(report, { headers: { "Cache-Control": "no-store" } });
}
