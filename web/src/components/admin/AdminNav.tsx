"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import styles from "./Panel.module.css";

const ITEMS = [
  ["/admin", "Panoramica di lancio"],
  ["/admin/lista", "Lista d'attesa"],
  ["/admin/codici", "Codici regalo"],
  ["/admin/referral", "Referral"],
  ["/admin/inviti", "Inviti pubblicati"],
  ["/admin/planner", "Wedding planner"],
  ["/admin/pareri", "Pareri"],
  ["/admin/catalogo", "Template e musica"],
  ["/admin/funnel", "Funnel dell'editor"],
] as const;

export function AdminNav() {
  const path = usePathname();
  const list = useRef<HTMLUListElement>(null);
  // Da telefono il menu scorre: la voce aperta si porta in vista.
  useEffect(() => {
    const el = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (list.current && el) list.current.scrollLeft = el.offsetLeft - 16;
  }, [path]);
  return (
    <ul ref={list} className={styles.nav}>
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
