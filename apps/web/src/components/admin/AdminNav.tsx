"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { Icon } from "@/components/Icon";

export type NavItem = { href: string; label: string; icon: "chart" | "ticket" | "inbox" | "mail" | "layers" | "star" | "tag"; badge?: number };

/** Voci del backoffice: quella aperta è evidenziata (anche nelle pagine di dettaglio). */
export function AdminNav({ items, label }: { items: NavItem[]; label: string }) {
  const path = usePathname();
  return (
    <nav className="admin-nav" aria-label={label}>
      <ul>
        {items.map((it) => {
          const active = it.href === "/admin" ? path === "/admin" : path.startsWith(it.href);
          return (
            <li key={it.href}>
              <Link href={it.href} className={`admin-nav__link${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined}>
                <Icon name={it.icon} size={18} />
                <span>{it.label}</span>
                {it.badge ? <span className="admin-nav__badge" aria-label={String(it.badge)}>{it.badge}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
