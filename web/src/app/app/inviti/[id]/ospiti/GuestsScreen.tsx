"use client";

import Link from "next/link";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button, Icon, useToast } from "@/components/ui";
import { cn } from "@/lib/cn";
import { deleteGuest, deleteReply, matchReply, type GuestResult } from "@/lib/guests/actions";
import { entries, statusOn, totals, type DayKey, type Entry, type Guest, type Reply } from "@/lib/guests/rules";
import { GuestForm } from "./GuestForm";
import styles from "./page.module.css";

type Props = {
  invitationId: string;
  days: Array<{ key: DayKey; label: string }>;
  guests: Guest[];
  replies: Reply[];
  opens: Record<string, number>;
  links: Record<string, string | null>;
  published: boolean;
  rsvpOn: boolean;
  /** Wedding planner: nomi degli sposi per i messaggi e totali per la cucina (senza dire di chi). */
  studio: { names: string; kitchen: Record<DayKey, { vegetarians: number; kitchenNotes: number }> } | null;
  /** false: guarda soltanto (sposi in revisione, collaboratori in sola lettura). */
  canWrite: boolean;
  /** Essential: elenco e totali delle risposte, senza lista invitati, menù ed export. */
  simple: boolean;
  importer: ReactNode;
  /** Interruttore degli avvisi via email. */
  notice: ReactNode;
};

export function GuestsScreen({ invitationId, days, guests, replies, opens, links, published, rsvpOn, studio, canWrite, simple, importer, notice }: Props) {
  const t = useTranslations("guests");
  const [day, setDay] = useState<DayKey>("main");
  const [query, setQuery] = useState("");
  const [waitingOnly, setWaitingOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<Guest | "new" | null>(null);

  const all = useMemo(() => entries(guests, replies), [guests, replies]);
  const sum = { ...totals(all, day), ...studio?.kitchen[day] };
  const home = studio ? `/pro/matrimoni/${invitationId}` : "/app";
  const q = query.trim().toLocaleLowerCase();
  const shown = all.filter((e) => {
    const s = statusOn(e, day);
    return s && (!waitingOnly || s === "waiting") && (!q || e.name.toLocaleLowerCase().includes(q));
  });
  const pct = sum.invited ? Math.round((sum.yes / sum.invited) * 100) : 0;
  const freeWithoutReply = guests.filter((g) => !replies.some((r) => r.guestId === g.id));

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <Link href={home} className={styles.back} aria-label={t(studio ? "backStudio" : "back")}>
          <Icon name="arrowLeft" size={18} />
        </Link>
        {sum.yes > 0 && !simple && (
          <a className={styles.export} href={`/api/inviti/${invitationId}/catering?giorno=${day}`} download>
            {t(studio ? "exportStudioCta" : "exportCta")}
          </a>
        )}
      </header>
      <main className={styles.main}>
        <h1 className={`title ${styles.title}`}>{t("title")}</h1>

        {(!published || !rsvpOn) && (
          <p className={styles.notice}>
            {t(published ? "rsvpOff" : "notPublished")}{" "}
            {canWrite && <Link href={published ? `/app/inviti/${invitationId}/modifica/sezioni` : studio ? home : `/app/inviti/${invitationId}/pubblica`}>{t(published ? "rsvpOffCta" : "notPublishedCta")}</Link>}
          </p>
        )}

        {days.length > 1 && (
          <div className={styles.days} role="group" aria-label={t("daysLabel")}>
            {days.map((d) => (
              <button key={d.key} type="button" className={styles.day} aria-pressed={d.key === day} onClick={() => setDay(d.key)}>
                {d.label}
              </button>
            ))}
          </div>
        )}

        <div className={styles.overview}>
        <section className={styles.card} aria-label={t("summary")}>
          <div className={styles.big}>
            <p>
              <strong>{sum.yes}</strong> {guests.length ? t("ofInvited", { n: sum.invited }) : t("coming", { n: sum.yes })}
            </p>
            {guests.length > 0 && <span className={styles.pct}>{pct}%</span>}
          </div>
          <svg className={styles.bar} viewBox="0 0 100 4" preserveAspectRatio="none" aria-hidden="true">
            <rect width="100" height="4" className={styles.barRest} />
            {sum.invited > 0 && (
              <>
                <rect width={((sum.yes + sum.no) / sum.invited) * 100} height="4" className={styles.barNo} />
                <rect width={(sum.yes / sum.invited) * 100} height="4" className={styles.barYes} />
              </>
            )}
          </svg>
          <ul className={styles.legend}>
            <li className={styles.legendYes}>{t(simple ? "simple.yes" : "legend.yes", { n: sum.yes })}</li>
            <li className={styles.legendNo}>{t(simple ? "simple.no" : "legend.no", { n: sum.no })}</li>
            {guests.length > 0 && <li className={styles.legendWaiting}>{t("legend.waiting", { n: sum.waiting })}</li>}
          </ul>
        </section>

        {!simple && <ul className={styles.tiles}>
          {(["vegetarians", "children", "kitchenNotes"] as const).map((k) => (
            <li key={k}>
              <strong>{sum[k]}</strong>
              {t(`tiles.${k}`, { n: sum[k] })}
            </li>
          ))}
        </ul>}

        {sum.waitingEntries > 0 && published && (
          <div className={styles.remind}>
            <Icon name="mail" size={20} />
            <p>{t("remind.text", { n: sum.waiting })}</p>
            <Button size="sm" aria-pressed={waitingOnly} onClick={() => setWaitingOnly((v) => !v)}>
              {t(waitingOnly ? "remind.all" : "remind.cta")}
            </Button>
          </div>
        )}
        {waitingOnly && <p className={styles.tip}>{t("remind.tip")}</p>}

        </div>

        <div className={styles.people}>
        {!canWrite || simple ? null : editing ? (
          <GuestForm
            key={editing === "new" ? "new" : editing.id}
            invitationId={invitationId}
            days={days}
            guest={editing === "new" ? null : editing}
            onDone={() => setEditing(null)}
          />
        ) : (
          <Button variant="secondary" block className={styles.add} onClick={() => setEditing("new")}>
            <Icon name="plus" size={18} /> {t("add")}
          </Button>
        )}
        {importer}
        {simple && !all.length && <p className={styles.tip}>{t("simple.empty")}</p>}
        {!simple && !guests.length && !editing && <p className={styles.tip}>{t("listTip")}</p>}

        {all.length > 0 && (
          <>
            <label className={styles.search}>
              <span className="sr-only">{t("search")}</span>
              <input type="search" value={query} placeholder={t("search")} onChange={(e) => setQuery(e.target.value)} />
            </label>
            {shown.length ? (
              <ul className={styles.list}>
                {shown.map((e) => (
                  <Row
                    key={e.key}
                    entry={e}
                    day={day}
                    days={days}
                    invitationId={invitationId}
                    names={studio?.names ?? null}
                    canWrite={canWrite}
                    simple={simple}
                    opens={e.guest ? (opens[e.guest.id] ?? 0) : 0}
                    link={e.guest ? links[e.guest.id] : null}
                    remind={waitingOnly}
                    matches={e.guest ? [] : freeWithoutReply}
                    expanded={open === e.key}
                    onToggle={() => setOpen(open === e.key ? null : e.key)}
                    onEdit={() => {
                      setEditing(e.guest);
                      window.scrollTo({ top: 0 });
                    }}
                  />
                ))}
              </ul>
            ) : (
              <p className={styles.tip}>{t("nothing")}</p>
            )}
          </>
        )}
        </div>
        {notice}
        {simple && (
          <aside className={styles.inComplete} aria-labelledby="ospiti-complete">
            <h2 id="ospiti-complete">{t("simple.moreTitle")}</h2>
            <p>{t("simple.moreText")}</p>
            <Link href={`/app/inviti/${invitationId}/complete`}>{t("essentialCta")}</Link>
          </aside>
        )}
      </main>
    </div>
  );
}

type RowProps = {
  entry: Entry;
  day: DayKey;
  days: Props["days"];
  invitationId: string;
  names: string | null;
  canWrite: boolean;
  simple: boolean;
  opens: number;
  link: string | null;
  remind: boolean;
  matches: Guest[];
  expanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
};

function Row({ entry: e, day, days, invitationId, names, canWrite, simple, opens, link, remind, matches, expanded, onToggle, onEdit }: RowProps) {
  const t = useTranslations("guests");
  const toast = useToast();
  const [pending, start] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const status = statusOn(e, day)!;
  const r = e.reply;
  const extra = r ? r.companions + r.children : 0;
  const yes = status === "yes";

  const note = !r
    ? opens
      ? t("row.opened", { n: opens })
      : t("row.notOpened")
    : [
        yes && t(simple ? "simple.people" : "row.adults", { n: 1 + r.companions }),
        yes && r.children > 0 && t("row.children", { n: r.children }),
        yes && r.vegetarians > 0 && t("row.vegetarians", { n: r.vegetarians }),
        yes && r.allergies,
        r.lang !== "it" && t("row.language", { lang: r.lang.toUpperCase() }),
        r.late && t("row.late"),
      ]
        .filter(Boolean)
        .join(" · ");

  const run = (action: () => Promise<GuestResult>, done: string) =>
    start(async () => {
      const res = await action().catch(() => null);
      setConfirm(false);
      toast.show(res?.ok ? done : t("failed"), res?.ok ? undefined : { tone: "error" });
    });
  const text = !link ? "" : names ? t("studioText", { names, url: link }) : t(r ? "shareText" : "remindText", { url: link });
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link!);
      toast.show(t("row.copied"));
    } catch {
      toast.show(t("failed"), { tone: "error" });
    }
  };
  const whatsapp = link && (
    <a className={styles.action} href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener">
      <Icon name="chat" size={16} /> {t("row.whatsapp")}
    </a>
  );

  return (
    <li className={styles.row}>
      <button type="button" className={styles.rowHead} aria-expanded={expanded} onClick={onToggle}>
        <span className={styles.rowText}>
          <span className={styles.rowName}>
            {e.name}
            {yes && extra > 0 && ` + ${extra}`}
          </span>
          {note && <span className={styles.rowNote}>{note}</span>}
        </span>
        <span className={cn(styles.badge, styles[status])}>{t(`status.${status}`)}</span>
      </button>
      {remind && !expanded && whatsapp && <div className={styles.actions}>{whatsapp}</div>}
      {expanded && (
        <div className={styles.detail}>
          <dl>
            {r && e.guest && r.name !== e.guest.name && <Info label={t("row.answeredBy")} value={r.name} />}
            {days.length > 1 &&
              days.map((d) => {
                const s = statusOn(e, d.key);
                return <Info key={d.key} label={d.label} value={s ? t(`status.${s}`) : t("row.notInvited")} />;
              })}
            {e.guest && <Info label={t("form.people")} value={String(e.guest.people)} />}
            {e.guest?.table && <Info label={t("form.table")} value={e.guest.table} />}
            {r?.allergies && <Info label={t("export.allergies")} value={r.allergies} />}
            {r?.notes && <Info label={t("row.message")} value={r.notes} />}
          </dl>
          {e.guest && !link && <p className={styles.tip}>{t("row.linkLater")}</p>}
          <div className={styles.actions}>
            {whatsapp}
            {link && (
              <button type="button" className={styles.action} onClick={copy}>
                <Icon name="link" size={16} /> {t("row.copy")}
              </button>
            )}
            {canWrite && e.guest && (
              <button type="button" className={styles.action} onClick={onEdit}>
                {t("row.edit")}
              </button>
            )}
            {canWrite && <button
              type="button"
              className={cn(styles.action, styles.danger)}
              disabled={pending}
              onClick={() => {
                if (!confirm) return setConfirm(true);
                if (e.guest) run(() => deleteGuest(invitationId, e.guest!.id), t("row.removed"));
                else run(() => deleteReply(invitationId, r!.id), t("row.replyDeleted"));
              }}
            >
              {t(confirm ? "row.confirm" : e.guest ? "row.remove" : "row.deleteReply")}
            </button>}
          </div>
          {canWrite && !e.guest && matches.length > 0 && (
            <label className={styles.match}>
              {t("row.match")}
              <select value="" disabled={pending} onChange={(ev) => run(() => matchReply(invitationId, r!.id, ev.target.value), t("row.matched"))}>
                <option value="" disabled>
                  {t("row.matchChoose")}
                </option>
                {matches.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
    </li>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
