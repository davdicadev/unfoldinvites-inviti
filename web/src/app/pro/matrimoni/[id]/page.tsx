import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getTemplate, type InvitationContent } from "@unfold/templates";
import { CommentList } from "@/components/pro/CommentList";
import styles from "@/components/pro/Pro.module.css";
import { ProFrame } from "@/components/pro/ProFrame";
import { WeddingAccess } from "@/components/pro/WeddingAccess";
import { WeddingActions } from "@/components/pro/WeddingActions";
import { ButtonLink, Icon, ToastProvider } from "@/components/ui";
import { cn } from "@/lib/cn";
import { UUID } from "@/lib/editor/steps";
import { dayKeys, entries, statusOn } from "@/lib/guests/rules";
import { loadGuests, loadOpens, loadReplies, rsvpDb } from "@/lib/guests/server";
import { invitationContext } from "@/lib/invitations/context";
import { coupleNames } from "@/lib/invitations/notice";
import { todayInRome } from "@/lib/invitations/start-rules";
import { requirePartner } from "@/lib/pro/partner";
import { dateLabel, whenLabel } from "@/lib/pro/format";
import { weddingState } from "@/lib/pro/rules";
import { shownSections } from "@/lib/pro/sections";
import { inviteUrl } from "@/lib/publish/url";

export const metadata: Metadata = { title: "Unfold Pro" };
const SHOWN = 6;

/** WP-Matrimonio: a che punto siamo, accessi, commenti degli sposi, elenco ospiti. */
export default async function WeddingPage({ params }: PageProps<"/pro/matrimoni/[id]">) {
  const { id } = await params;
  const { supabase, studio, editor, owner, name } = await requirePartner();
  const tDelete = await getTranslations("delete");
  if (!UUID.test(id)) notFound();
  const { data: inv } = await supabase
    .from("invitations")
    .select("id, template_id, content, event_date, created_at, languages, published_slug, published_at, unlocked_at, invitation_access(email, mode, sent_at, opened_count, last_opened_at, token_used_at), review_comments(id, section_ref, body, author_name, status, created_at)")
    .eq("id", id)
    .eq("studio_id", studio.id)
    .maybeSingle();
  const ctx = inv && (await invitationContext(id));
  if (!inv || !ctx) notFound();

  const [t, locale] = await Promise.all([getTranslations("pro"), getLocale()]);
  const content = inv.content as unknown as InvitationContent;
  const access = inv.invitation_access[0] ?? null;
  const db = await rsvpDb();
  const [guests, replies, opens] = await Promise.all([loadGuests(supabase, id), loadReplies(db, id), loadOpens(db, id)]);
  const list = entries(guests, replies);
  const days = dayKeys(content.days?.length ?? 1);
  const names = coupleNames(content);
  const online = !!inv.published_slug;
  const state = weddingState({ date: inv.event_date, online, sentAt: access?.sent_at ?? null, approvedAt: access?.token_used_at ?? null }, todayInRome());
  const labels = new Map(shownSections(inv.template_id, content, locale).map((s) => [s.ref, s.label]));
  const comments = [...inv.review_comments].sort((a, b) => (a.status === b.status ? b.created_at.localeCompare(a.created_at) : a.status === "open" ? -1 : 1));
  const open = comments.filter((c) => c.status === "open").length;
  const place = String((content.event as { place?: string } | undefined)?.place ?? "");
  const n = (k: string, v?: Record<string, string | number>) => t(`wedding.stepNotes.${k}` as "wedding.stepNotes.toSend", v as never);

  const steps: Array<{ key: "ready" | "sent" | "approval" | "online"; done: boolean; now?: boolean; note: string }> = [
    { key: "ready", done: true, note: n("created", { date: dateLabel(inv.created_at, locale, false) }) },
    {
      key: "sent",
      done: !!access?.sent_at,
      note: access?.sent_at ? [n("opened", { n: access.opened_count }), access.last_opened_at && n("last", { when: whenLabel(access.last_opened_at, locale) })].filter(Boolean).join(" · ") : n("toSend"),
    },
    {
      key: "approval",
      done: !!access?.token_used_at,
      now: !!access?.sent_at && !access.token_used_at,
      note: access?.token_used_at
        ? [n("approved", { when: whenLabel(access.token_used_at, locale) }), ctx.changed && n("changed")].filter(Boolean).join(" · ")
        : open
          ? n("comments", { n: open })
          : access?.sent_at
            ? n("waiting")
            : "",
    },
    { key: "online", done: online, now: !online && !!access?.token_used_at, note: online && inv.published_at ? n("online", { date: dateLabel(inv.published_at, locale, false) }) : n(access?.token_used_at ? "canPublish" : "toPublish") },
  ];

  const status = (e: (typeof list)[number]) => {
    const answers = days.map((d) => statusOn(e, d));
    if (answers.includes("yes")) return "yes" as const;
    if (e.reply) return "no" as const;
    if (e.guest && opens.byGuest[e.guest.id]) return "opened" as const;
    return online ? ("notOpened" as const) : ("notSent" as const);
  };

  return (
    <ToastProvider>
      <ProFrame task>
        <main className={styles.weddingPage}>
          <header className={styles.band}>
            <Link href="/pro" className={styles.bandBack}>
              <Icon name="arrowLeft" size={16} /> {t("wedding.back")}
            </Link>
            <div className={styles.bandRow}>
              <div>
                <span className={cn(styles.chip, styles[`chip_${state}`])}>{t(`state.${state}`)}</span>
                <h1 className="title">{names}</h1>
                <p>{[inv.event_date && dateLabel(inv.event_date, locale), place, getTemplate(inv.template_id)?.name, inv.languages.join("/").toUpperCase()].filter(Boolean).join(" · ")}</p>
              </div>
              <WeddingActions
                id={id}
                canEdit={editor}
                state={state}
                online={online}
                url={online ? inviteUrl(inv.published_slug!) : null}
                hasCouple={!!access}
                sent={!!access?.sent_at}
                approved={!!access?.token_used_at}
                changed={ctx.changed}
                paid={!!inv.unlocked_at}
                credits={studio.partner_credits}
              />
            </div>
          </header>
          <div className={styles.weddingGrid}>
            <div className={styles.stack}>
              <section className={styles.card} aria-labelledby="punto">
                <h2 id="punto" className={styles.cardTitle}>
                  {t("wedding.status")}
                </h2>
                <ol className={styles.steps}>
                  {steps.map((s) => (
                    <li key={s.key} data-state={s.done ? "done" : s.now ? "now" : "todo"}>
                      <span className={styles.dot}>{s.done && <Icon name="check" size={14} strokeWidth={2.4} />}</span>
                      <span>
                        <strong>{t(`wedding.steps.${s.key}`)}</strong>
                        <small>{s.note}</small>
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
              <WeddingAccess
                id={id}
                editable={editor}
                me={t("wedding.accessYou", { name: name || studio.name, studio: studio.name })}
                line={studio.signature || t("brand.curated", { studio: studio.name })}
                email={access?.email ? String(access.email) : ""}
                values={{ mode: access?.mode ?? "review", replies: ctx.repliesTo, brand: ctx.showBrand }}
              />
              {editor && (
                <section className={styles.card} aria-labelledby="altro">
                  <h2 id="altro" className={styles.cardTitle}>
                    {t("wedding.tools")}
                  </h2>
                  <nav className={styles.menu} aria-labelledby="altro">
                    <Link href={`/app/inviti/${id}/privacy`}>
                      {t("wedding.pin")} <Icon name="arrowRight" size={16} />
                    </Link>
                    <Link href={`/app/inviti/${id}/busta`}>
                      {t("wedding.envelope")} <Icon name="arrowRight" size={16} />
                    </Link>
                    {online && (
                      <Link href={`/app/inviti/${id}/scarica`}>
                        {t("wedding.offline")} <Icon name="arrowRight" size={16} />
                      </Link>
                    )}
                    {owner && (
                      <Link href={`/app/inviti/${id}/elimina`}>
                        {tDelete("title")} <Icon name="arrowRight" size={16} />
                      </Link>
                    )}
                  </nav>
                </section>
              )}
            </div>
            <div className={styles.stack}>
              <section id="commenti" className={styles.card} aria-labelledby="commenti-titolo">
                <div className={styles.between}>
                  <h2 id="commenti-titolo" className={styles.cardTitle}>
                    {t("wedding.comments")}
                  </h2>
                  {open > 0 && <span className={styles.note}>{t("wedding.commentsOpen", { n: open })}</span>}
                </div>
                {comments.length ? (
                  <CommentList
                    editable={editor}
                    comments={comments.map((c) => ({
                      id: c.id,
                      author: c.author_name || t("wedding.someone"),
                      on: t("wedding.on", { author: c.author_name || t("wedding.someone"), section: labels.get(c.section_ref ?? "") ?? t("wedding.general"), when: whenLabel(c.created_at, locale) }),
                      body: c.body,
                      open: c.status === "open",
                    }))}
                  />
                ) : (
                  <p className={styles.note}>{t("wedding.commentsNone")}</p>
                )}
              </section>
              <section className={styles.card} aria-labelledby="ospiti-titolo">
                <div className={styles.between}>
                  <h2 id="ospiti-titolo" className={styles.cardTitle}>
                    {t("wedding.guests")}
                  </h2>
                  <ButtonLink href={`/pro/matrimoni/${id}/ospiti`} variant="secondary" size="sm">
                    {t("wedding.guestsAll")}
                  </ButtonLink>
                </div>
                {list.length ? (
                  <table className={styles.guests}>
                    <thead>
                      <tr>
                        {(["name", "people", "table", "state"] as const).map((c) => (
                          <th key={c} scope="col">
                            {t(`wedding.cols.${c}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {list.slice(0, SHOWN).map((e) => (
                        <tr key={e.guest?.id ?? e.reply!.id}>
                          <th scope="row">{e.name}</th>
                          <td>{e.guest?.people ?? 1 + e.reply!.companions + e.reply!.children}</td>
                          <td>{e.guest?.table ?? "–"}</td>
                          <td>{t(`wedding.guestState.${status(e)}`)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
                <p className={styles.note}>
                  {list.length ? (list.length > SHOWN ? t("wedding.more", { n: list.length - SHOWN }) : t("wedding.guestsNote")) : t("wedding.guestsNone")}
                </p>
              </section>
            </div>
          </div>
        </main>
      </ProFrame>
    </ToastProvider>
  );
}
