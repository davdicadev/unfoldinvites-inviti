import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button, Card } from "@/components/ui";
import { signOut } from "@/lib/auth/actions";
import { createClient, getCurrentUser } from "@/lib/supabase/server";
import { cn } from "@/lib/cn";
import { Assistant } from "./Assistant";
import { AreaFrame } from "../AreaFrame";
import styles from "../InvitationList.module.css";

const EMAIL = "ciao@unfoldinvites.com";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("help");
  return { title: t("title") };
}

/** Aiuto: domande frequenti, assistente AI, email e uscita. */
export default async function HelpPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/app/accesso?next=/app/aiuto");
  const t = await getTranslations("help");
  const tDelete = await getTranslations("delete");
  const supabase = await createClient();
  const { data } = await supabase.from("invitations").select("id, published_slug").eq("owner_id", user.id).eq("product", "invitation").eq("tier", "complete").order("created_at", { ascending: false });
  const guestsOf = (data?.find((i) => i.published_slug) ?? data?.[0])?.id ?? null;
  return (
    <AreaFrame guestsOf={guestsOf}>
    <div className={styles.page}>
      <main className={cn(styles.body, styles.help)}>
        <h1 className="title">{t("title")}</h1>
        <div className={styles.account}>
        {process.env.ANTHROPIC_API_KEY && <Assistant email={EMAIL} />}
        <Card>
          {(["change", "guests", "pin", "envelope", "duration", "delete"] as const).map((k) => (
            <details key={k} className={styles.faq}>
              <summary>{t(`faq.${k}.q`)}</summary>
              <p>{t(`faq.${k}.a`)}</p>
            </details>
          ))}
        </Card>
        </div>
        <div className={styles.account}>
        <Card>
          <h2 className={styles.helpTitle}>{t("writeTitle")}</h2>
          <p className="text">{t("writeText")}</p>
          <a className={styles.codeLink} href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
        </Card>
        <Link className={styles.codeLink} href="/app/informativa">
          {t("dataLink")}
        </Link>
        <p className={styles.meta}>{t("signedInAs", { email: user.email ?? "" })}</p>
        <form action={signOut}>
          <Button type="submit" variant="secondary" block>
            {t("signOut")}
          </Button>
        </form>
        <section className={styles.dangerZone} aria-labelledby="elimina-account">
          <h2 id="elimina-account">{tDelete("dangerTitle")}</h2>
          <p>{tDelete("dangerText")}</p>
          <Link href="/app/aiuto/account">{tDelete("accountTitle")}</Link>
        </section>
        </div>
      </main>
    </div>
    </AreaFrame>
  );
}
