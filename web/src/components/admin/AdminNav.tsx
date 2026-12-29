"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./Panel.module.css";

const ITEMS = [
  ["/admin", "Panoramica di lancio"],
  ["/admin/lista", "Lista d'attesa"],
  ["/admin/codici", "Codici regalo"],
  ["/admin/referral", "Referral"],
  ["/admin/inviti", "Inviti pubblicati"],
  ["/admin/pareri", "Pareri"],
  ["/admin/catalogo", "Template e musica"],
  ["/admin/funnel", "Funnel dell'editor"],
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <ul className={styles.nav}>
      {ITEMS.map(([href, label]) => (
        <li key={href}>
          <Link href={href} aria-current={path === href ? "page" : undefined}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
