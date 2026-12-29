import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { includedTemplate, INCLUDED_PRODUCTS, templates } from "@unfold/templates";
import { ButtonLink, Card, Icon, Logo } from "@/components/ui";
import { createIncluded } from "@/lib/invitations/included";
import { coupleNames } from "@/lib/invitations/notice";
import { reviewUrl } from "@/lib/pro/review-link";
import { studioSession } from "@/lib/pro/server";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { AreaFrame } from "./AreaFrame";
import styles from "./InvitationList.module.css";

type Row = {
  id: string;
  product: string;
  tier: "essential" | "complete";
  template_id: string;
  unlocked_at: string | null;
  published_slug: string | null;
  parent_invitation_id: string | null;
  content: unknown;
};

/**
 * Tutti gli inviti con il loro stato e, sotto, Save the Date e 3D Pop-Up (inclusi nel Complete, a
 * parte con Essential). È la voce "Inviti" e, finché niente è online, anche la Home.
 */
export async function InvitationList({ deleted = false }: { deleted?: boolean }) {
  const tDelete = await getTranslations("delete");
  const user = await getCurrentUser();
  if (!user) redirect("/app/accesso");
  const t = await getTranslations("home");
  const supabase = await createClient();
  const select = "id, product, tier, template_id, unlocked_at, published_slug, parent_invitation_id, content";
  let { data } = await supabase.from("invitations").select(select).eq("owner_id", user.id).order("created_at", { ascending: false });
  let rows = (data ?? []) as Row[];

  // Complete sbloccati a cui manca un prodotto incluso (per esempio arrivato dopo): si crea ora.
  const missing = rows.filter((r) => {
    if (r.product !== "invitation" || r.tier !== "complete" || !r.unlocked_at) return false;
    const parent = templates[r.template_id as keyof typeof templates];
    return parent && INCLUDED_PRODUCTS.some((p) => includedTemplate(templates, parent, p) && !rows.some((c) => c.parent_invitation_id === r.id && c.product === p));
  });
  if (missing.length) {
    for (const r of missing) await createIncluded(r.id);
    // Con un segnale React non riusa la risposta della stessa lettura fatta poco sopra.
    const again = AbortSignal.timeout(10_000);
    ({ data } = await supabase.from("invitations").select(select).eq("owner_id", user.id).order("created_at", { ascending: false }).abortSignal(again));
    rows = (data ?? []) as Row[];
  }
  const invitations = rows.filter((r) => r.product === "invitation");

  // Inviti preparati da un wedding planner per questa email.
  const { data: shared } = await supabase.rpc("my_studio_invitations");
  if (!rows.length && !shared?.length && (await studioSession())) redirect("/pro");
  const { data: sharedRows } = shared?.length ? await supabase.from("invitations").select("id, content, published_slug").in("id", shared.map((s) => s.invitation_id)) : { data: [] };
  const byStudio = await Promise.all(
    (shared ?? []).map(async (s) => {
      const row = sharedRows?.find((r) => r.id === s.invitation_id);
      return { ...s, name: coupleNames(row?.content), online: !!row?.published_slug, url: s.sent ? new URL(await reviewUrl(s.access_id)).pathname : null };
    }),
  );

  const guestsOf = invitations.find((i) => i.tier === "complete" && i.published_slug)?.id ?? invitations.find((i) => i.tier === "complete")?.id ?? null;

  return (
    <AreaFrame guestsOf={guestsOf}>
    <div className={styles.page}>
      <header className={styles.band}>
        <span className={styles.logo}>
          <Logo onDark />
        </span>
        <p className="eyebrow eyebrow-light">{t("eyebrow")}</p>
        <h1 className={`title ${styles.heroTitle}`}>{t("title")}</h1>
      </header>
      <main className={styles.body}>
        {deleted && (
          <p role="status" className={styles.meta}>
            {tDelete("done")}
          </p>
        )}
        {byStudio.length > 0 && (
          <section aria-label={t("invitations")} className={styles.list}>
            {byStudio.map((s) => (
              <Card key={s.invitation_id}>
                <article className={styles.invitation} aria-label={s.name}>
                  <div className={styles.invitationHead}>
                    <Link className={styles.draftLink} href={s.mode === "edit" ? `/app/inviti/${s.invitation_id}/modifica/giorni` : (s.url ?? `/app/inviti/${s.invitation_id}/anteprima`)}>
                      {s.name}
                      <Icon name="arrowRight" size={16} />
                    </Link>
                    <p className={styles.meta}>
                      {t("byStudio", { studio: s.studio })} · {s.online ? t("state.online") : t(s.approved ? "approvedState" : "draftState")}
                    </p>
                  </div>
                  <div className={styles.links}>
                    {s.url && !s.online && (
                      <Link className={styles.codeLink} href={s.url}>
                        {t("reviewInvite")}
                      </Link>
                    )}
                    {s.replies && (
                      <Link className={styles.codeLink} href={`/app/inviti/${s.invitation_id}/ospiti`}>
                        {t("guests")}
                      </Link>
                    )}
                  </div>
                </article>
              </Card>
            ))}
          </section>
        )}
        {invitations.length > 0 && (
          <section aria-labelledby="home-invitations" className={styles.list}>
            <h2 id="home-invitations" className="eyebrow">
              {t("invitations")}
            </h2>
            {invitations.map((inv) => {
              const c = inv.content as { couple?: { partner1?: string; partner2?: string } };
              const name = `${c.couple?.partner1 ?? ""} & ${c.couple?.partner2 ?? ""}`;
              const state = inv.published_slug ? "online" : inv.unlocked_at ? "unlocked" : "draft";
              const parent = templates[inv.template_id as keyof typeof templates];
              return (
                <Card key={inv.id}>
                  <article className={styles.invitation} aria-label={name}>
                    <div className={styles.invitationHead}>
                      <Link className={styles.draftLink} href={`/app/inviti/${inv.id}/modifica/giorni`}>
                        {name}
                        <Icon name="arrowRight" size={16} />
                      </Link>
                      <p className={styles.meta}>
                        {inv.tier === "complete" ? "Complete" : "Essential"} · {t(`state.${state}`)}
                      </p>
                    </div>
                    <div className={styles.links}>
                    {state === "draft" && (
                      <Link className={styles.codeLink} href={`/app/inviti/${inv.id}/codice`}>
                        {t("haveCode")}
                      </Link>
                    )}

                    {state !== "online" && (
                      <Link className={styles.codeLink} href={`/app/inviti/${inv.id}/busta`}>
                        {t("changeEnvelope")}
                      </Link>
                    )}

                    {inv.tier === "complete" && (
                      <Link className={styles.codeLink} href={`/app/inviti/${inv.id}/ospiti`}>
                        {t("guests")}
                      </Link>
                    )}
                      <Link className={styles.codeLink} href={`/app/inviti/${inv.id}/elimina`} aria-label={`${t("delete")}: ${name}`}>
                        {t("delete")}
                      </Link>
                    </div>

                    <div className={styles.included}>
                      <h3 className={styles.includedTitle}>{inv.tier === "complete" ? t("includedTitle") : t("extraTitle")}</h3>
                      <ul className={styles.includedList}>
                        {INCLUDED_PRODUCTS.map((p) => {
                          const child = rows.find((r) => r.parent_invitation_id === inv.id && r.product === p);
                          const available = parent ? includedTemplate(templates, parent, p) : null;
                          let status: string;
                          if (inv.tier !== "complete") status = t("extraStatus");
                          else if (child) status = child.published_slug ? t("state.online") : t("readyStatus");
                          else if (!available) status = t("comingStatus");
                          else status = t("afterCodeStatus");
                          return (
                            <li key={p} className={styles.includedItem}>
                              <span>
                                <span className={styles.includedName}>{t(`products.${p}`)}</span>
                                <span className={styles.includedStatus}>{status}</span>
                              </span>
                              {child && (
                                <Link className={styles.previewLink} href={`/app/inviti/${child.id}/modifica/giorni`} aria-label={t("editOf", { product: t(`products.${p}`) })}>
                                  {t("edit")}
                                </Link>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </article>
                </Card>
              );
            })}
          </section>
        )}
        <ButtonLink href="/app/inizia" block className={styles.create}>
          {t("create")}
        </ButtonLink>
      </main>
    </div>
    </AreaFrame>
  );
}
