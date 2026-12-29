import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getTemplate } from "@unfold/templates";
import { InviteStage } from "@/components/invite/InviteStage";
import { ButtonLink, Icon, Logo, type IconName } from "@/components/ui";
import { cn } from "@/lib/cn";
import { dayKeys, entries, statusOn, totals, type DayKey, type Entry } from "@/lib/guests/rules";
import { loadGuests, loadOpens, loadReplies, rsvpDb } from "@/lib/guests/server";
import { canChangeEnvelope, envelopeUntil } from "@/lib/invitations/envelope";
import { invitationPin } from "@/lib/invitations/pin";
import { todayInRome } from "@/lib/invitations/start-rules";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { AreaFrame } from "./AreaFrame";
import { InvitationList } from "./InvitationList";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("home");
  return { title: t("metaTitle") };
}

type Content = { couple?: { partner1?: string; partner2?: string }; days?: Array<{ date: string }>; languages?: string[]; sections?: Array<{ type: string; enabled?: boolean }> };

/** D4-Dashboard: la Home degli sposi quando l'invito è online. Prima mostra l'elenco degli inviti. */
export default async function CoupleHome() {
  const user = await getCurrentUser();
  if (!user) redirect("/app/accesso");
  const supabase = await createClient();
  const { data: inv } = await supabase
    .from("invitations")
    .select("id, tier, template_id, event_date, pin_version, published_at, content")
    .eq("owner_id", user.id)
    .eq("product", "invitation")
    .not("published_slug", "is", null)
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!inv) return <InvitationList />;

  const t = await getTranslations("dashboard");
  const locale = await getLocale();
  const complete = inv.tier === "complete";
  const db = await rsvpDb();
  const [guests, replies, opens, pin] = await Promise.all([
    complete ? loadGuests(supabase, inv.id) : [],
    loadReplies(db, inv.id),
    loadOpens(db, inv.id),
    invitationPin(inv.id, inv.pin_version),
  ]);
  const content = inv.content as unknown as Content;
  // Con Essential le risposte (semplici) si accendono a scelta: spente e senza risposte non si mostrano.
  const answering = complete || replies.length > 0 || !!content.sections?.some((s) => s.type === "rsvp" && s.enabled !== false);
  const dates = (content.days ?? []).map((d) => d.date);
  const keys = dayKeys(dates.length);
  const list = entries(guests, replies);
  const sum = totals(list, "main");
  const latest = list.filter((e) => e.reply).slice(0, 6);
  const days = inv.event_date ? Math.round((Date.parse(inv.event_date) - Date.parse(todayInRome())) / 86_400_000) : null;
  const utc = (d: string) => new Date(`${d}T12:00:00Z`);
  const when = dates.length ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).formatRange(utc(dates[0]), utc(dates[dates.length - 1])) : "";
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  const dayName = (k: DayKey) => weekday.format(utc(dates[keys.indexOf(k)]));

  const detail = (e: Entry) => {
    const invited = keys.filter((k) => statusOn(e, k));
    const yes = invited.filter((k) => statusOn(e, k) === "yes");
    const attendance = !yes.length ? t("no") : yes.length === invited.length ? t(invited.length > 1 ? "allDays" : "yes", { n: invited.length }) : t("onlyDays", { days: yes.map(dayName).join(", ") });
    return [attendance, yes.length > 0 && e.reply!.vegetarians > 0 && t("vegetarians", { n: e.reply!.vegetarians }), e.reply!.lang !== "it" && e.reply!.lang.toUpperCase()].filter(Boolean).join(" · ");
  };

  const shortDate = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "Europe/Rome" });
  const rows: Array<{ href: string; icon: IconName; label: string; side?: string | null }> = [
    { href: `/app/inviti/${inv.id}/modifica/giorni`, icon: "pencil", label: t("edit") },
    ...(canChangeEnvelope(inv.published_at) ? [{ href: `/app/inviti/${inv.id}/busta`, icon: "envelope" as const, label: t("envelope"), side: t("freeUntil", { date: shortDate.format(envelopeUntil(inv.published_at)!) }) }] : []),
    { href: `/app/inviti/${inv.id}/privacy`, icon: "lock", label: t("pin"), side: pin },
    { href: `/app/inviti/${inv.id}/scarica`, icon: "download", label: t("offline") },
  ];

  return (
    <AreaFrame guestsOf={inv.id}>
    <div className={styles.page}>
      <header className={styles.head}>
        <Logo />
        <Link href="/app/aiuto" className={styles.avatar} aria-label={t("account")}>
          {(content.couple?.partner1 ?? user.email ?? "U").charAt(0).toUpperCase()}
        </Link>
      </header>
      <main className={cn(styles.main, !answering && styles.noGuests)}>
        <section className={styles.hero} aria-labelledby="sposi">
          <div className={styles.heroText}>
          <div className={styles.heroTop}>
            <span className={styles.online}>{t("online")}</span>
            <span>{[getTemplate(inv.template_id)?.name, content.languages?.map((l) => l.toUpperCase()).join(" + ")].filter(Boolean).join(" · ")}</span>
          </div>
          <h1 id="sposi" className={`title ${styles.names}`}>
            {content.couple?.partner1} <em>&amp;</em> {content.couple?.partner2}
          </h1>
          <p className={styles.when}>{[days !== null && days >= 0 && (days === 0 ? t("today") : t("daysLeft", { n: days })), when].filter(Boolean).join(" · ")}</p>
          <ul className={styles.numbers}>
            <Num n={opens.total} label={t("opens", { n: opens.total })} />
            {answering && <Num n={sum.yes} label={t("coming", { n: sum.yes })} />}
            {answering && <Num n={sum.no} label={t("notComing", { n: sum.no })} />}
          </ul>
          <div className={styles.heroActions}>
            <ButtonLink href={`/app/inviti/${inv.id}/pubblicato`} variant="light">
              {t("share")}
            </ButtonLink>
            <ButtonLink href={`/app/inviti/${inv.id}/modifica/giorni`} variant="ghostLight">
              {t("modify")}
            </ButtonLink>
          </div>
          </div>
          <InviteStage id={inv.id} bare />
        </section>

        {answering && (
          <section className={styles.latest} aria-labelledby="ultime">
            <div className={styles.sectionHead}>
              <h2 id="ultime">{t("latest")}</h2>
              <Link href={`/app/inviti/${inv.id}/ospiti`}>{t("all")}</Link>
            </div>
            {latest.length ? (
              <ul className={styles.card}>
                {latest.map((e) => {
                  const coming = keys.some((k) => statusOn(e, k) === "yes");
                  const extra = e.reply!.companions + e.reply!.children;
                  return (
                    <li key={e.key} className={styles.reply}>
                      <span className={cn(styles.initials, !coming && styles.off)} aria-hidden="true">
                        {e.name.split(/\s+/).filter((w) => !/^(e|and|&)$/i.test(w)).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("")}
                      </span>
                      <span className={styles.replyText}>
                        <strong>
                          {e.name}
                          {extra > 0 && ` + ${extra}`}
                        </strong>
                        {detail(e)}
                      </span>
                      <span className={styles.side}>{ago(e.reply!.updatedAt, locale)}</span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={`${styles.card} ${styles.empty}`}>{t("noReplies")}</p>
            )}
          </section>
        )}

        <section className={styles.yours} aria-labelledby="invito">
          <div className={styles.sectionHead}>
            <h2 id="invito">{t("yours")}</h2>
          </div>
          <nav className={styles.card} aria-labelledby="invito">
            {rows.map((r) => (
              <Link key={r.href} href={r.href} className={styles.action}>
                <span className={styles.icon}>
                  <Icon name={r.icon} size={16} />
                </span>
                {r.label}
                {r.side && <span className={styles.side}>{r.side}</span>}
              </Link>
            ))}
          </nav>
        </section>

        <section className={styles.opinion} aria-labelledby="parere">
          <h2 id="parere" className="title">
            {t("opinionTitle")}
          </h2>
          <p>{t("opinionText")}</p>
          <div className={styles.heroActions}>
            <ButtonLink href={`/app/inviti/${inv.id}/parere`} size="sm">
              {t("opinionCta")}
            </ButtonLink>
            <ButtonLink href={`/app/inviti/${inv.id}/pubblicato#regalo`} size="sm" variant="secondary">
              {t("giftCta")}
            </ButtonLink>
          </div>
        </section>
      </main>
    </div>
    </AreaFrame>
  );
}

function Num({ n, label }: { n: number; label: string }) {
  return (
    <li>
      <strong>{n}</strong>
      {label}
    </li>
  );
}

/** "2 h fa", "ieri", "3 giorni fa". */
function ago(iso: string, locale: string): string {
  const minutes = Math.round((Date.parse(iso) - Date.now()) / 60_000);
  const f = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style: "short" });
  if (minutes > -1) return f.format(0, "second");
  if (minutes > -60) return f.format(minutes, "minute");
  if (minutes > -1440) return f.format(Math.round(minutes / 60), "hour");
  return f.format(Math.round(minutes / 1440), "day");
}
