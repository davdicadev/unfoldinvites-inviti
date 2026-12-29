import type { NextRequest } from "next/server";
import { CODE_FILTERS, codeState, listCodes, type CodeFilter } from "@/lib/admin/codes";
import { adminSession } from "@/lib/admin/server";
import { csv } from "@/lib/guests/rules";

/** Codici regalo in CSV, con gli stessi filtri della pagina. */
export async function GET(request: NextRequest) {
  const s = await adminSession();
  if (!s) return new Response("Accesso negato", { status: 403 });
  const p = request.nextUrl.searchParams;
  const filter = (CODE_FILTERS.includes(p.get("stato") as CodeFilter) ? p.get("stato") : "") as CodeFilter;
  const lines: string[][] = [["Codice", "Versione", "Origine", "Stato", "Invito", "Scadenza", "Usato il", "Nota"]];
  for (let from = 0; from < 20_000; from += 1000) {
    const { rows, total } = await listCodes(s.supabase, filter, (p.get("q") ?? "").slice(0, 80), from, 1000);
    for (const c of rows) {
      lines.push([c.code, c.tier, c.source, codeState(c), c.invitations?.published_slug ?? "", c.expires_at.slice(0, 10), c.used_at?.slice(0, 10) ?? "", c.note ?? ""]);
    }
    if (from + rows.length >= total || !rows.length) break;
  }
  return new Response(csv(lines), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="codici-regalo.csv"', "Cache-Control": "private, no-store" } });
}
