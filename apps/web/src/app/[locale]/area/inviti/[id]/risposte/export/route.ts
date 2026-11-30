import { getFormatter, getTranslations } from "next-intl/server";
import { listRsvp } from "@/lib/publish/worker-client";
import { loadInvitation } from "@/lib/wizard/server";

/** Una cella CSV: tra virgolette, e senza formule (un testo che inizia con = + - @ non viene eseguito da Excel). */
function cell(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** Export delle risposte per Excel (CSV con il separatore ";" e i caratteri italiani). Solo il proprietario. */
export async function GET(_req: Request, { params }: RouteContext<"/[locale]/area/inviti/[id]/risposte/export">) {
  const { id } = await params;
  const inv = await loadInvitation(id);
  if (!inv || inv.status !== "published") return new Response("Invito non trovato", { status: 404 });
  const t = await getTranslations("responses");
  const format = await getFormatter();
  const responses = await listRsvp(inv.id);
  const dayCols = inv.content.days.map((d) => format.dateTime(new Date(`${d.date}T12:00:00`), { weekday: "short", day: "numeric", month: "short" }));
  const header = [t("csv.name"), ...dayCols, t("csv.companions"), t("csv.allergies"), t("csv.notes"), t("csv.lang"), t("csv.late"), t("csv.received")];
  const rows = responses.map((r) => [
    r.name,
    ...inv.content.days.map((d) => (r.days[d.id] ? t("yes") : t("no"))),
    r.attending ? r.companions : 0,
    r.allergies ?? "",
    r.notes ?? "",
    r.lang.toUpperCase(),
    r.late ? t("yes") : "",
    format.dateTime(new Date(r.createdAt), { dateStyle: "short", timeStyle: "short" }),
  ]);
  const csv = "﻿" + [header, ...rows].map((row) => row.map(cell).join(";")).join("\r\n") + "\r\n";
  const name = `risposte-${inv.content.couple.partner1}-${inv.content.couple.partner2}`
    .normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
