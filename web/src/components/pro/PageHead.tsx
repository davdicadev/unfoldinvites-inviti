import type { ReactNode } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Icon } from "@/components/ui";
import styles from "./Pro.module.css";

/** Titolo di pagina; `back` è la freccia da telefono, dove il menu dello studio è una pagina. */
export async function PageHead({ title, intro, eyebrow, back, children }: { title: string; intro?: string; eyebrow?: string; back?: string; children?: ReactNode }) {
  const t = await getTranslations("pro.nav");
  return (
    <header className={styles.head}>
      {back && (
        <Link href={back} className={styles.back} aria-label={t("studio")}>
          <Icon name="arrowLeft" size={18} />
        </Link>
      )}
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="title">{title}</h1>
        {intro && <p className={styles.note}>{intro}</p>}
      </div>
      {children}
    </header>
  );
}
