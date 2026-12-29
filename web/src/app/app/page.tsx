import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { includedTemplate, INCLUDED_PRODUCTS, templates } from "@unfold/templates";
import { Button, ButtonLink, Card, Icon, Logo } from "@/components/ui";
import { signOut } from "@/lib/auth/actions";
import { createIncluded } from "@/lib/invitations/included";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("home");
  return { title: t("metaTitle") };
}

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

// Provvisoria: l'area sposi (D4-Dashboard) arriva nella Fase 3. Intanto mostra gli inviti con
// il loro stato e, sotto, Save the Date e 3D Pop-Up (inclusi nel Complete, a parte con Essential).
export default async function CoupleHome() {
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
    ({ data } = await supabase.from("invitations").select(select).eq("owner_id", user.id).order("created_at", { ascending: false }));
    rows = (data ?? []) as Row[];
  }
  const invitations = rows.filter((r) => r.product === "invitation");

  return (
    <div className={styles.page}>
      <header className={styles.band}>
        <Logo onDark />
        <p className="eyebrow eyebrow-light">{t("eyebrow")}</p>
        <h1 className={`title ${styles.heroTitle}`}>{t("title")}</h1>
      </header>
      <main className={styles.body}>
        <Card>
          <p className="text">{t("signedInAs", { email: user.email ?? "" })}</p>
          <p className="text">{t("soon")}</p>
        </Card>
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
                    {state === "draft" && (
                      <Link className={styles.codeLink} href={`/app/inviti/${inv.id}/codice`}>
                        {t("haveCode")}
                      </Link>
                    )}

                    {inv.tier === "complete" && (
                      <Link className={styles.codeLink} href={`/app/inviti/${inv.id}/ospiti`}>
                        {t("guests")}
                      </Link>
                    )}

                    <div className={styles.included}>
                      <h3 className={styles.includedTitle}>{inv.tier === "complete" ? t("includedTitle") : t("extraTitle")}</h3>
                      <ul className={styles.includedList}>
                        {INCLUDED_PRODUCTS.map((p) => {
                          const child = rows.find((r) => r.parent_invitation_id === inv.id && r.product === p);
                          const available = parent ? includedTemplate(templates, parent, p) : null;
                          let status: string;
                          if (inv.tier !== "complete") status = t("extraStatus");
                          else if (child) status = t("readyStatus");
                          else if (!available) status = t("comingStatus");
                          else status = t("afterCodeStatus");
                          return (
                            <li key={p} className={styles.includedItem}>
                              <span>
                                <span className={styles.includedName}>{t(`products.${p}`)}</span>
                                <span className={styles.includedStatus}>{status}</span>
                              </span>
                              {child && (
                                <Link className={styles.previewLink} href={`/app/inviti/${child.id}/anteprima`} aria-label={t("previewOf", { product: t(`products.${p}`) })}>
                                  {t("preview")}
                                </Link>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      {inv.tier === "complete" && rows.some((r) => r.parent_invitation_id === inv.id) && <p className={styles.includedNote}>{t("editSoon")}</p>}
                    </div>
                  </article>
                </Card>
              );
            })}
          </section>
        )}
        <ButtonLink href="/app/inizia" block>
          {t("create")}
        </ButtonLink>
        <form action={signOut}>
          <Button type="submit" variant="secondary" block>
            {t("signOut")}
          </Button>
        </form>
      </main>
    </div>
  );
}
