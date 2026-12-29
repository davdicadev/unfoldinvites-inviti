import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui";
import { ProFrame } from "@/components/pro/ProFrame";
import type { GuestRole } from "@/lib/guests/server";
import { AreaFrame } from "../../AreaFrame";
import styles from "./privacy/page.module.css";

type Props = {
  invitation: { id: string; tier: string; /** Con uno studio cambiano la cornice e dove si torna. */ role?: GuestRole };
  title: string;
  back: string;
  /** Spiegazione sotto il titolo: da computer resta a sinistra. */
  intro?: ReactNode;
  children: ReactNode;
};

/** Pagina di un solo compito sull'invito: una colonna da telefono, due da computer. */
export function TaskPage({ invitation, title, back, intro, children }: Props) {
  const studio = invitation.role?.startsWith("studio");
  const page = (
      <main className={styles.page}>
        <div className={styles.lead}>
          <Link href={studio ? `/pro/matrimoni/${invitation.id}` : "/app"} className={styles.back} aria-label={back}>
            <Icon name="arrowLeft" size={18} />
          </Link>
          <h1 className={`title ${styles.title}`}>{title}</h1>
          {intro}
        </div>
        <div className={styles.content}>{children}</div>
      </main>
  );
  if (studio) return <ProFrame task>{page}</ProFrame>;
  return (
    <AreaFrame task guestsOf={invitation.tier === "complete" ? invitation.id : null}>
      {page}
    </AreaFrame>
  );
}
