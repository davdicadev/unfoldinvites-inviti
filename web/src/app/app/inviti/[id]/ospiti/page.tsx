import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ButtonLink, ToastProvider } from "@/components/ui";
import { guestCoder } from "@/lib/guests/links";
import { dayKeys, type Guest } from "@/lib/guests/rules";
import { loadGuests, loadOpens, loadReplies, ownInvitation, rsvpDb } from "@/lib/guests/server";
import { inviteUrl } from "@/lib/publish/url";
import { getCurrentUser } from "@/lib/supabase/server";
import { AreaFrame } from "../../../AreaFrame";
import { GuestsScreen } from "./GuestsScreen";
import { NoticeSwitch } from "./NoticeSwitch";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("guests");
  return { title: t("metaTitle") };
}

type Day = { date: string; title?: string | Record<string, string> };

/** D4-RSVP: chi ci sarà, giorno per giorno, con la lista degli invitati e i link personali. */
export default async function GuestsPage({ params }: PageProps<"/app/inviti/[id]/ospiti">) {
  const { id } = await params;
  if (!(await getCurrentUser())) redirect(`/app/accesso?next=/app/inviti/${id}/ospiti`);
  const inv = await ownInvitation(id);
  if (!inv) notFound();
  const t = await getTranslations("guests");

  // Le risposte fanno parte del Complete: con Essential si spiega e si propone il passaggio.
  if (inv.tier !== "complete") {
    return (
      <AreaFrame guestsOf={null}>
      <main className={`${styles.page} ${styles.locked}`}>
        <h1 className={`title ${styles.title}`}>{t("title")}</h1>
        <p className="text">{t("essential")}</p>
        <ButtonLink href={`/app/inviti/${id}/complete`}>{t("essentialCta")}</ButtonLink>
        <ButtonLink href="/app" variant="secondary">
          {t("back")}
        </ButtonLink>
      </main>
      </AreaFrame>
    );
  }

  const db = await rsvpDb();
  const [guests, replies, opens, code, locale] = await Promise.all([loadGuests(inv.supabase, id), loadReplies(db, id), loadOpens(db, id), guestCoder(id), getLocale()]);
  const content = inv.content as unknown as { days?: Day[]; sections?: Array<{ type: string; enabled?: boolean }> };
  const days = content.days ?? [];
  const keys = dayKeys(days.length);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const labels = keys.map((key, i) => {
    const d = days[i];
    const title = typeof d?.title === "string" ? d.title : (d?.title?.[locale] ?? d?.title?.it ?? "");
    const short = d?.date ? weekday.format(new Date(`${d.date}T12:00:00Z`)) : "";
    return { key, label: [short.charAt(0).toUpperCase() + short.slice(1), title].filter(Boolean).join(" · ") };
  });
  const link = (g: Guest) => (inv.published_slug ? `${inviteUrl(inv.published_slug)}?i=${code(g.id)}` : null);

  return (
    <AreaFrame guestsOf={id}>
    <ToastProvider>
      <GuestsScreen
      invitationId={id}
      days={labels}
      guests={guests}
      replies={replies}
      opens={opens.byGuest}
      links={Object.fromEntries(guests.map((g) => [g.id, link(g)]))}
      published={!!inv.published_slug}
      rsvpOn={!!content.sections?.some((s) => s.type === "rsvp" && s.enabled !== false)}
      notice={<NoticeSwitch id={id} initial={inv.notify_replies} />}
      />
    </ToastProvider>
    </AreaFrame>
  );
}
