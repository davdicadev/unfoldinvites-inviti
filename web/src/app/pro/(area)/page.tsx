import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { CopyLink } from "@/components/pro/CopyLink";
import { Meter } from "@/components/pro/Meter";
import styles from "@/components/pro/Pro.module.css";
import { WeddingGrid } from "@/components/pro/WeddingGrid";
import { ButtonLink } from "@/components/ui";
import { cn } from "@/lib/cn";
import { todayInRome } from "@/lib/invitations/start-rules";
import { daysTo } from "@/lib/pro/format";
import { partnerLink } from "@/lib/pro/partner-link";
import { initials } from "@/lib/pro/rules";
import { requireStudio } from "@/lib/pro/server";
import { latestReplies, loadWeddings, type Wedding } from "@/lib/pro/weddings";

/** WP-Studio da computer, "Oggi" (WP-Mobile) da telefono. In attesa di approvazione: cosa succede ora. */
export default async function ProHome() {
  const { studio, name, editor } = await requireStudio();
  const t = await getTranslations("pro");
  if (studio.status === "pending") return <Pending email={studio.contact_email} />;

  const weddings = await loadWeddings();
  const today = todayInRome();
  const hour = Number(new Intl.DateTimeFormat("it", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Rome" }).format(new Date()));
  const hello = t(`home.${hour < 13 ? "morning" : hour < 18 ? "afternoon" : "evening"}`);
  const count = (...states: Wedding["state"][]) => weddings.filter((w) => states.includes(w.state)).length;
  const upcoming = weddings.filter((w) => w.state !== "done" && w.date);
  const byId = new Map(weddings.map((w) => [w.id, w.names]));
  const replies = await latestReplies(weddings.filter((w) => w.state === "online").map((w) => w.id));
  const todos = upcoming.flatMap((w) => todoOf(w, daysTo(w.date!, today))).sort((a, b) => a.rank - b.rank);

  return (
    <main className={styles.page}>
      {/* Telefono */}
      <div className={styles.today}>
        <header className={styles.todayHead}>
          <Link href="/pro/studio" className={cn(styles.avatar, styles.avatarDark)} aria-label={t("nav.profile")}>
            {initials(studio.name)}
          </Link>
          <p>
            <strong>{studio.name}</strong>
            <small>Unfold Pro</small>
          </p>
        </header>
        <h1 className="title">{t("nav.today")}</h1>
        <section className={styles.greenCard} aria-labelledby="da-fare">
          <h2 id="da-fare" className="eyebrow eyebrow-light">
            {t("home.todo")}
          </h2>
          {todos.length ? (
            <ul className={styles.todos}>
              {todos.slice(0, 3).map(({ w, kind, n, href }) => (
                <li key={w.id}>
                  <p>{t(`home.todos.${kind}`, { names: w.names, n })}</p>
                  <ButtonLink href={href} variant="light" size="sm">
                    {t(`home.todos.${kind}Cta`)}
                  </ButtonLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.todoNone}>{t(weddings.length ? "home.todoNone" : "home.empty")}</p>
          )}
        </section>
        {upcoming.length > 0 && (
          <section aria-labelledby="prossimi">
            <h2 id="prossimi" className={styles.cardTitle}>
              {t("home.next")}
            </h2>
            <ul className={styles.carousel}>
              {upcoming.slice(0, 8).map((w) => (
                <li key={w.id}>
                  <Link href={`/pro/matrimoni/${w.id}`} className={styles.next}>
                    <small>{t("home.in", { n: daysTo(w.date!, today) })}</small>
                    <strong>{w.names}</strong>
                    <span>{w.place}</span>
                    <Meter className={styles.meter} value={w.state === "online" ? w.replies : { draft: 1, review: 2, approved: 3 }[w.state as "draft"]} max={w.state === "online" ? w.people || w.replies : 4} />
                    <em>{w.state === "online" ? t("card.replies", { n: w.replies, people: w.people }) : t(`state.${w.state}`)}</em>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section aria-labelledby="ultime">
          <h2 id="ultime" className={styles.cardTitle}>
            {t("home.latest")}
          </h2>
          {replies.length ? (
            <ul className={styles.replies}>
              {replies.map((r) => (
                <li key={r.id}>
                  <Link href={`/pro/matrimoni/${r.invitation}/ospiti`}>
                    <span>
                      <strong>
                        {r.name}
                        {r.extra > 0 && ` + ${r.extra}`}
                      </strong>
                      <small>
                        {byId.get(r.invitation)}
                        {r.lang !== "it" && ` · ${r.lang.toUpperCase()}`}
                      </small>
                    </span>
                    <span className={cn(styles.chip, r.coming ? styles.chip_online : styles.chip_done)}>{t(r.coming ? "home.coming" : "home.notComing")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.note}>{t("home.latestNone")}</p>
          )}
        </section>
        {studio.partner_code && (
          <section className={styles.codeCard}>
            <div>
              <h2>{t("home.codeTitle")}</h2>
              <p>{t.rich("home.codeText", { code: studio.partner_code, strong: (c) => <strong>{c}</strong> })}</p>
            </div>
            <CopyLink url={partnerLink(studio.partner_code)} label={t("code.copy")} done={t("code.copied")} />
          </section>
        )}
      </div>

      {/* Computer */}
      <div className={styles.desk}>
        <header className={styles.head}>
          <div>
            <p className="eyebrow">{[hello, name].filter(Boolean).join(" ")}</p>
            <h1 className="title">{t("home.title")}</h1>
          </div>
          {editor && <ButtonLink href="/pro/nuovo">+ {t("home.new")}</ButtonLink>}
        </header>
        <dl className={styles.counters}>
          {(
            [
              ["draft", count("draft", "approved")],
              ["review", count("review")],
              ["online", count("online")],
              ["replies", weddings.reduce((n, w) => n + w.replies, 0)],
            ] as const
          ).map(([k, n]) => (
            <div key={k}>
              <dt>{t(`home.counters.${k}`)}</dt>
              <dd>{n}</dd>
            </div>
          ))}
        </dl>
        <WeddingGrid weddings={weddings} />
      </div>
    </main>
  );
}

type Todo = { w: Wedding; kind: "comments" | "approved" | "waiting" | "draft"; n: number; rank: number; href: string };

/** La cosa più importante da fare per un matrimonio, se c'è. */
function todoOf(w: Wedding, days: number): Todo[] {
  const page = `/pro/matrimoni/${w.id}`;
  if (w.openComments) return [{ w, kind: "comments", n: w.openComments, rank: 0, href: `${page}#commenti` }];
  if (w.state === "approved") return [{ w, kind: "approved", n: 0, rank: 1, href: page }];
  if (w.state === "review" && !w.openedAt && Date.now() - Date.parse(w.sentAt!) > 2 * 864e5) return [{ w, kind: "waiting", n: 0, rank: 2, href: page }];
  if (w.state === "draft" && days <= 90) return [{ w, kind: "draft", n: days, rank: 3 + days, href: page }];
  return [];
}

async function Pending({ email }: { email: string }) {
  const t = await getTranslations("pro.pending");
  return (
    <main className={styles.page}>
      <section className={styles.pending}>
        <p className="eyebrow eyebrow-light">{t("eyebrow")}</p>
        <h1 className="title">{t.rich("title", { em: (c) => <em>{c}</em> })}</h1>
        <p>{t("text", { email })}</p>
        <div className={styles.row}>
          <ButtonLink href="/pro/marchio" variant="light">
            {t("brand")}
          </ButtonLink>
          <ButtonLink href="/pro/studio" variant="ghostLight">
            {t("edit")}
          </ButtonLink>
        </div>
      </section>
    </main>
  );
}
