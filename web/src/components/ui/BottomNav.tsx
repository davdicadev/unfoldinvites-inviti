"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./Icon";
import styles from "./BottomNav.module.css";

export type BottomNavItem = { href: string; label: string; icon: IconName };

export type BottomNavProps = {
  items: ReadonlyArray<BottomNavItem>;
  label?: string;
};

/** Barra in basso dell'area sposi (Home, Ospiti, Inviti, Aiuto) e del planner da telefono. */
export function BottomNav({ items, label = "Navigazione principale" }: BottomNavProps) {
  const pathname = usePathname();
  // La voce attiva è quella con il prefisso più lungo che corrisponde al percorso.
  const active = items
    .filter((it) => pathname === it.href || pathname.startsWith(`${it.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav aria-label={label} className={styles.nav}>
      {items.map((it) => (
        <Link key={it.href} href={it.href} className={styles.item} aria-current={it.href === active ? "page" : undefined}>
          <Icon name={it.icon} />
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
