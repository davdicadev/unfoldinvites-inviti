import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getTranslations, setRequestLocale } from "next-intl/server";
import { pickText } from "@unfold/templates/client";
import { ResponsesList } from "./ResponsesList";
import { SiteHeader } from "@/components/SiteHeader";
import { listRsvp, type RsvpResponse } from "@/lib/publish/worker-client";
import { loadInvitation } from "@/lib/wizard/server";
import "@/styles/wizard.css";

export const metadata: Metadata = { robots: { index: false } };

export default async function ResponsesPage({ params }: PageProps<"/[locale]/area/inviti/[id]/risposte">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const inv = await loadInvitation(id);
  if (!inv) notFound();
  const t = await getTranslations("responses");
  const format = await getFormatter();
  const primary = inv.content.languages[0];

  let message: string | null = null;
  let responses: RsvpResponse[] = [];
  if ((inv.content.tier ?? "complete") !== "complete") message = t("essential");
  else if (inv.status !== "published") message = t("notPublished");
  else {
    try {
      responses = await listRsvp(inv.id);
    } catch {
      message = t("unavailable");
    }
  }

  // Per ogni giorno: quante risposte sì e quante persone (con gli accompagnatori).
  const days = inv.content.days.map((d) => {
    const yes = responses.filter((r) => r.days[d.id]);
    return {
      id: d.id,
      short: format.dateTime(new Date(`${d.date}T12:00:00`), { weekday: "short", day: "numeric" }),
      long: [format.dateTime(new Date(`${d.date}T12:00:00`), { weekday: "long", day: "numeric", month: "long" }), d.title ? pickText(d.title, locale, primary) : null].filter(Boolean).join(" · "),
      people: yes.reduce((n, r) => n + 1 + r.companions, 0),
      yes: yes.length,
    };
  });

  return (
    <>
      <SiteHeader signedIn />
      <main id="main" className="main narrow">
        <div className="page-head">
          <p className="caps">{t("eyebrow")}</p>
          <h1 className="title">{t("title")}</h1>
          {!message ? <p className="lead">{t("subtitle", { count: responses.length })}</p> : null}
        </div>
        {message ? <p className="panel panel--sage responses__msg">{message}</p> : (
          <>
            <ul className="responses__days">
              {days.map((d) => (
                <li key={d.id} className="responses__day" data-testid={`day-${d.id}`}>
                  <span className="caps">{days.length > 1 ? d.short : t("title")}</span>
                  <span className="responses__people">{d.people}</span>
                  <span className="small">{t("coming", { count: d.people })}</span>
                  <span className="small">{t("guests", { count: d.yes })}</span>
                </li>
              ))}
            </ul>
            <ResponsesList invitationId={inv.id} responses={responses} days={days.map(({ id: dayId, short, long }) => ({ id: dayId, short, long }))} />
            <p className="small responses__privacy">{t("privacy")}</p>
          </>
        )}
      </main>
    </>
  );
}
