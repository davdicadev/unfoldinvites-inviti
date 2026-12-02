import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { Link } from "@/i18n/navigation";
import { ilikeAny } from "@/lib/admin/search";
import { createClient } from "@/lib/supabase/server";
import { ApplicationActions } from "./ApplicationActions";

const FILTERS = ["new", "approved", "rejected", "all"] as const;
type Filter = (typeof FILTERS)[number];

export default async function ApplicationsPage({ params, searchParams }: PageProps<"/[locale]/admin/candidature">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;
  const filter: Filter = typeof sp.stato === "string" && (FILTERS as readonly string[]).includes(sp.stato) ? (sp.stato as Filter) : "new";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 60) : "";
  const t = await getTranslations("applications");
  const format = await getFormatter();
  const supabase = await createClient();

  let query = supabase.from("applications")
    .select("id, names, email, event_date, location, guests, preferred_template, message, status, created_at, reviewed_at, invitation_code, std_code, email_sent_at")
    .order("created_at", { ascending: false }).limit(200);
  if (filter !== "all") query = query.eq("status", filter);
  const search = ilikeAny(["names", "email"], q);
  if (search) query = query.or(search);
  const { data: rows } = await query;
  const { count: open } = await supabase.from("applications").select("id", { count: "exact", head: true }).eq("status", "new");
  // La candidatura aperta resta visibile anche se esce dal filtro (per esempio appena approvata).
  const wanted = typeof sp.id === "string" && /^[0-9a-f-]{36}$/.test(sp.id) ? sp.id : null;
  const outside = wanted && !rows?.some((r) => r.id === wanted)
    ? (await supabase.from("applications").select("id, names, email, event_date, location, guests, preferred_template, message, status, created_at, reviewed_at, invitation_code, std_code, email_sent_at").eq("id", wanted).maybeSingle()).data
    : null;
  const selected = outside ?? rows?.find((r) => r.id === wanted) ?? rows?.[0] ?? null;
  const date = (d: string | null) => (d ? format.dateTime(new Date(`${d}T12:00:00`), { day: "numeric", month: "long", year: "numeric" }) : "—");
  const tag = (s: string) => (s === "new" ? "tag tag-new" : s === "approved" ? "tag tag-ok" : "tag tag-archived");
  const href = (extra: Record<string, string>) => ({ pathname: "/admin/candidature", query: { stato: filter, ...(q ? { q } : {}), ...extra } });

  return (
    <>
      <div className="admin-head">
        <div>
          <p className="caps">{t("eyebrow")}</p>
          <h1 className="title">{t("title")}</h1>
        </div>
      </div>
      <div className="admin-split">
        <section className="admin-card" aria-label={t("list")}>
          <div className="admin-tools">
            <form role="search" action="" method="get">
              <input type="hidden" name="stato" value={filter} />
              <input className="admin-search" type="search" name="q" defaultValue={q} placeholder={t("search")} aria-label={t("search")} />
            </form>
            <nav className="admin-tabs" aria-label={t("filter")}>
              {FILTERS.map((f) => (
                <Link key={f} href={{ pathname: "/admin/candidature", query: { stato: f } }} aria-current={f === filter ? "page" : undefined}>
                  {t(`filters.${f}`)}{f === "new" && open ? ` ${open}` : ""}
                </Link>
              ))}
            </nav>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th>{t("couple")}</th><th>{t("date")}</th><th>{t("place")}</th><th>{t("status")}</th></tr></thead>
              <tbody>
                {(rows ?? []).map((r) => (
                  <tr key={r.id} className={r.id === selected?.id ? "is-selected" : undefined} data-testid="application">
                    <td><Link href={href({ id: r.id })}>{r.names}</Link></td>
                    <td>{date(r.event_date)}</td>
                    <td>{r.location ?? "—"}</td>
                    <td><span className={tag(r.status)}>{t(`statuses.${r.status}`)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows?.length ? <p className="admin-empty">{t("empty")}</p> : null}
          </div>
        </section>
        {selected ? (
          <section className="admin-card" aria-labelledby="detail" data-testid="application-detail">
            <p className="caps">{t("receivedOn", { date: format.dateTime(new Date(selected.created_at), { day: "numeric", month: "long" }) })}</p>
            <h2 id="detail" className="detail-title">{selected.names}</h2>
            <dl className="detail-list">
              <dt>{t("email")}</dt><dd><a href={`mailto:${selected.email}`}>{selected.email}</a></dd>
              <dt>{t("date")}</dt><dd>{date(selected.event_date)}</dd>
              <dt>{t("place")}</dt><dd>{selected.location ?? "—"}</dd>
              <dt>{t("guests")}</dt><dd>{selected.guests ?? "—"}</dd>
              <dt>{t("template")}</dt><dd>{selected.preferred_template ? (getTemplate(selected.preferred_template)?.name ?? selected.preferred_template) : "—"}</dd>
            </dl>
            {selected.message ? <p className="detail-quote">“{selected.message}”</p> : null}
            {selected.status === "approved" ? (
              <dl className="detail-list">
                <dt>{t("invitationCode")}</dt><dd className="mono">{selected.invitation_code}</dd>
                <dt>{t("stdCode")}</dt><dd className="mono">{selected.std_code}</dd>
                <dt>{t("emailSent")}</dt><dd>{selected.email_sent_at ? format.dateTime(new Date(selected.email_sent_at), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : t("notSent")}</dd>
              </dl>
            ) : null}
            <ApplicationActions id={selected.id} status={selected.status} emailSent={!!selected.email_sent_at} />
          </section>
        ) : null}
      </div>
    </>
  );
}
