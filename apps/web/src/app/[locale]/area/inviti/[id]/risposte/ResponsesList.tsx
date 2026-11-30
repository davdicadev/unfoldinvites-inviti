"use client";

import { useMemo, useState, useTransition } from "react";
import { useFormatter, useTranslations } from "next-intl";
import type { RsvpResponse } from "@/lib/publish/worker-client";
import { deleteResponse } from "./actions";

type Day = { id: string; short: string; long: string };
type Filter = "all" | "allergies" | "no" | "late";

export function ResponsesList({ invitationId, responses, days }: { invitationId: string; responses: RsvpResponse[]; days: Day[] }) {
  const t = useTranslations("responses");
  const format = useFormatter();
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState(responses);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState<string | null>(null);

  const counts = {
    all: items.length,
    allergies: items.filter((r) => r.allergies).length,
    no: items.filter((r) => !r.attending).length,
    late: items.filter((r) => r.late).length,
  };
  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return items.filter((r) =>
      (filter === "all" || (filter === "allergies" && r.allergies) || (filter === "no" && !r.attending) || (filter === "late" && r.late))
      && (!q || r.name.toLocaleLowerCase().includes(q)));
  }, [items, filter, query]);

  const remove = (r: RsvpResponse) => start(async () => {
    if (await deleteResponse(invitationId, r.id)) {
      setItems((all) => all.filter((x) => x.id !== r.id));
      setNotice(t("deleted"));
    }
    setConfirming(null);
  });

  return (
    <section className="responses" aria-label={t("title")}>
      <div className="responses__tools">
        <label className="responses__search">
          <span className="visually-hidden">{t("search")}</span>
          <input className="input" type="search" placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <a className="pill pill-sm pill-outline" href={`/area/inviti/${invitationId}/risposte/export`} download>{t("export")}</a>
      </div>
      <div className="segs segs--sm" role="radiogroup" aria-label={t("title")}>
        {(["all", "allergies", "no", "late"] as const).map((f) => (
          <button key={f} type="button" role="radio" aria-checked={filter === f} className="seg" onClick={() => setFilter(f)}>
            {t(`filters.${f}`)} {counts[f]}
          </button>
        ))}
      </div>
      {notice ? <p role="status" className="notice">{notice}</p> : null}
      {items.length === 0 ? <p className="small responses__empty">{t("empty")}</p> : shown.length === 0 ? <p className="small responses__empty">{t("none")}</p> : (
        <ul className="responses__list">
          {shown.map((r) => (
            <li key={r.id} className="card response" data-testid="response">
              <div className="row-between">
                <p className="response__name">{r.name}</p>
                <span className="lang">{r.lang.toUpperCase()}</span>
              </div>
              <ul className="response__days" aria-label={days.length > 1 ? t("daysLabel") : undefined}>
                {days.map((d) => (
                  <li key={d.id} className={`response__day${r.days[d.id] ? " is-yes" : ""}`} title={d.long}>
                    <span aria-hidden="true">{days.length > 1 ? d.short : ""}</span>
                    <span className={days.length > 1 ? "visually-hidden" : ""}>{days.length > 1 ? `${d.long}: ` : ""}{r.days[d.id] ? t("yes") : t("no")}</span>
                  </li>
                ))}
                {r.attending ? <li className="small response__comp">{t("companions", { count: r.companions })}</li> : null}
              </ul>
              {r.allergies ? <p className="response__allergies">{r.allergies}</p> : null}
              {r.notes ? <p className="response__notes">“{r.notes}”</p> : null}
              <div className="row-between response__foot">
                <span className="small">
                  {t("received", { date: format.dateTime(new Date(r.createdAt), { day: "numeric", month: "short" }) })}
                  {r.late ? <span className="tag tag-draft response__late">{t("lateTag")}</span> : null}
                </span>
                {confirming === r.id ? (
                  <span className="row">
                    <button type="button" className="link-serif response__confirm" disabled={pending} onClick={() => remove(r)}>{t("confirm")}</button>
                    <button type="button" className="link-serif" onClick={() => setConfirming(null)}>{t("cancel")}</button>
                  </span>
                ) : (
                  <button type="button" className="link-serif" aria-label={t("confirmDelete", { name: r.name })} onClick={() => setConfirming(r.id)}>{t("delete")}</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
