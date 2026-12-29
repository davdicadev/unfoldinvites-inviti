"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";
import { Logo } from "./Logo";
import styles from "./BottomNav.module.css";

export type BottomNavItem = { href: string; label: string; icon: IconName; /** Altri percorsi che appartengono alla voce. */ also?: ReadonlyArray<string> };

export type BottomNavProps = {
  items: ReadonlyArray<BottomNavItem>;
  label?: string;
  /** Da computer diventa una barra in alto, con il logo. */
  wide?: boolean;
  /** Si vede solo da computer. */
  phoneHidden?: boolean;
};

/** Barra in basso dell'area sposi (Home, Ospiti, Inviti, Aiuto) e del planner da telefono. */
export function BottomNav({ items, label = "Navigazione principale", wide, phoneHidden }: BottomNavProps) {
  const pathname = usePathname();
  // La voce attiva è quella con il prefisso più lungo che corrisponde al percorso.
  const active = items
    .flatMap((it) => [it.href, ...(it.also ?? [])].map((path) => ({ href: it.href, path })))
    .filter(({ path }) => pathname === path || pathname.startsWith(`${path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0]?.href;

  return (
    <nav aria-label={label} className={cn(styles.nav, wide && styles.wide, phoneHidden && styles.phoneHidden)}>
      {wide && (
        <Link href={items[0].href} className={styles.brand}>
          <Logo />
        </Link>
      )}
      {items.map((it) => (
        <Link key={it.href} href={it.href} className={styles.item} aria-current={it.href === active ? "page" : undefined}>
          <Icon name={it.icon} />
          {it.label}
        </Link>
      ))}
    </nav>
  );
}
