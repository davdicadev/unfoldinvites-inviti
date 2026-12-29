"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui";
import styles from "./ProFrame.module.css";

export function SideNav({ items }: { items: Array<{ href: string; label: string }> }) {
  const path = usePathname();
  const active = path.startsWith("/pro/matrimoni") || path.startsWith("/app/inviti") ? "/pro" : path;
  return (
    <ul className={styles.nav}>
      {items.map((it) => (
        <li key={it.href}>
          <Link href={it.href} aria-current={active === it.href ? "page" : undefined}>
            {it.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Pulsante + da telefono, dove si guardano i matrimoni (sui moduli coprirebbe i campi). */
export function AddButton({ label }: { label: string }) {
  if (!["/pro", "/pro/matrimoni", "/pro/calendario"].includes(usePathname())) return null;
  return (
    <Link href="/pro/nuovo" className={styles.add} aria-label={label}>
      <Icon name="plus" size={26} />
    </Link>
  );
}
