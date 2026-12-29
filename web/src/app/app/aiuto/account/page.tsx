import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DeleteForm } from "@/components/account/DeleteForm";
import { Icon } from "@/components/ui";
import { deleteAccount } from "@/lib/invitations/delete-actions";
import { getCurrentUser } from "@/lib/supabase/server";
import { AreaFrame } from "../../AreaFrame";
import styles from "../../inviti/[id]/privacy/page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("delete");
  return { title: t("accountTitle") };
}

export default async function DeleteAccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/app/accesso?next=/app/aiuto/account");
  const t = await getTranslations("delete");
  return (
    <AreaFrame task guestsOf={null}>
      <main className={styles.page}>
        <div className={styles.lead}>
          <Link href="/app/aiuto" className={styles.back} aria-label={t("backHelp")}>
            <Icon name="arrowLeft" size={18} />
          </Link>
          <h1 className={`title ${styles.title}`}>{t("accountTitle")}</h1>
          <p className={styles.text}>{t("accountIntro", { email: user.email ?? "" })}</p>
        </div>
        <div className={styles.content}>
          <section className={styles.card}>
            <h2 className={styles.cardTitle}>{t("whatTitle")}</h2>
            <ul className={styles.points}>
              <li>{t("account1")}</li>
              <li>{t("account2")}</li>
              <li>{t("account3")}</li>
            </ul>
          </section>
          <section className={styles.card}>
            <DeleteForm action={deleteAccount} confirm={t("accountConfirm")} submit={t("accountSubmit")} />
          </section>
        </div>
      </main>
    </AreaFrame>
  );
}
