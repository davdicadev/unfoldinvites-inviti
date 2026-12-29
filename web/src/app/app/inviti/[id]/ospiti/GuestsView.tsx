import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ProFrame } from "@/components/pro/ProFrame";
import { ButtonLink, ToastProvider } from "@/components/ui";
import { guestCoder } from "@/lib/guests/links";
import { dayKeys, DAY_KEYS, entries, forStudio, totals, type Guest } from "@/lib/guests/rules";
import { loadGuests, loadOpens, loadReplies, ownInvitation, rsvpDb } from "@/lib/guests/server";
import { invitationContext } from "@/lib/invitations/context";
import { coupleNames } from "@/lib/invitations/notice";
import { inviteUrl } from "@/lib/publish/url";
import { getCurrentUser } from "@/lib/supabase/server";
import { AreaFrame } from "../../../AreaFrame";
import { GuestImport } from "./GuestImport";
import { GuestsScreen } from "./GuestsScreen";
import { NoticeSwitch } from "./NoticeSwitch";
import styles from "./page.module.css";

type Day = { date: string; title?: string | Record<string, string> };

/** D4-RSVP: chi ci sarà, giorno per giorno, con la lista degli invitati e i link personali. */
export async function GuestsView({ id, area }: { id: string; area: "app" | "pro" }) {
  const pro = area === "pro";
  if (!(await getCurrentUser())) redirect(pro ? `/pro/accesso?next=/pro/matrimoni/${id}/ospiti` : `/app/accesso?next=/app/inviti/${id}/ospiti`);
  const inv = await ownInvitation(id);
  if (!inv) notFound();
  const studio = inv.role.startsWith("studio");
  if (studio !== pro) redirect(studio ? `/pro/matrimoni/${id}/ospiti` : `/app/inviti/${id}/ospiti`);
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
  const [guests, allReplies, opens, code, locale] = await Promise.all([loadGuests(inv.supabase, id), loadReplies(db, id), loadOpens(db, id), guestCoder(id), getLocale()]);
  // Le esigenze alimentari sono dati sanitari: allo studio arrivano solo i totali (docs/DECISIONI.md).
  const kitchen = studio
    ? Object.fromEntries(DAY_KEYS.map((d) => { const { vegetarians, kitchenNotes } = totals(entries(guests, allReplies), d); return [d, { vegetarians, kitchenNotes }]; }))
    : null;
  const shared = studio && (await invitationContext(id))?.repliesTo === "both";
  const replies = studio ? allReplies.map((r) => forStudio(r, shared)) : allReplies;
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

  const canWrite = inv.role === "owner" || inv.role === "studio" || inv.role === "couple";
  const screen = (
    <ToastProvider>
      <GuestsScreen
      invitationId={id}
      studio={studio ? { names: coupleNames(inv.content), kitchen: kitchen as never } : null}
      canWrite={canWrite}
      importer={inv.role === "studio" ? <GuestImport id={id} days={labels} /> : null}
      days={labels}
      guests={guests}
      replies={replies}
      opens={opens.byGuest}
      links={Object.fromEntries(guests.map((g) => [g.id, link(g)]))}
      published={!!inv.published_slug}
      rsvpOn={!!content.sections?.some((s) => s.type === "rsvp" && s.enabled !== false)}
      notice={inv.role === "owner" || inv.role === "studio" ? <NoticeSwitch id={id} initial={inv.notify_replies} /> : null}
      />
    </ToastProvider>
  );
  return pro ? <ProFrame task>{screen}</ProFrame> : <AreaFrame guestsOf={id}>{screen}</AreaFrame>;
}
