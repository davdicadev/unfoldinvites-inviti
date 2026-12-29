import type { NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { cateringCsv, cateringStudioCsv, DAY_KEYS, entries, type DayKey } from "@/lib/guests/rules";
import { loadGuests, loadReplies, ownInvitation, rsvpDb } from "@/lib/guests/server";

/** "Esporta per il catering": chi viene in un giorno, con menù e allergie (CSV per Excel). */
export async function GET(request: NextRequest, { params }: RouteContext<"/api/inviti/[id]/catering">) {
  const { id } = await params;
  const day = request.nextUrl.searchParams.get("giorno") as DayKey;
  const inv = DAY_KEYS.includes(day) ? await ownInvitation(id) : null;
  if (!inv) return new Response(null, { status: 404 });
  // L'esportazione è del Complete.
  if (inv.tier !== "complete") return new Response(null, { status: 403 });
  const t = await getTranslations("guests.export");
  const [guests, replies] = await Promise.all([loadGuests(inv.supabase, id), loadReplies(await rsvpDb(), id)]);
  const head = { name: t("name"), adults: t("adults"), children: t("children"), vegetarians: t("vegetarians"), allergies: t("allergies"), table: t("table"), total: t("total"), needs: t("needs") };
  const csv = (inv.role.startsWith("studio") ? cateringStudioCsv : cateringCsv)(entries(guests, replies), day, head);
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="catering-${t(`file.${day}`)}.csv"`, "Cache-Control": "no-store" },
  });
}
