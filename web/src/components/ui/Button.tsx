import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "light" | "ghostLight" | "danger";

type Common = {
  variant?: ButtonVariant;
  size?: "md" | "sm";
  block?: boolean;
  children: ReactNode;
};

function classes({ variant = "primary", size = "md", block }: Omit<Common, "children">, extra?: string) {
  return cn(styles.button, styles[variant], size === "sm" && styles.sm, block && styles.block, extra);
}

export type ButtonProps = Common & ComponentProps<"button"> & { loading?: boolean };

/** Bottone a pillola. `loading` lo disattiva e annuncia l'attesa. */
export function Button({ variant, size, block, loading, disabled, className, children, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={classes({ variant, size, block }, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {children}
    </button>
  );
}

export type ButtonLinkProps = Common & ComponentProps<typeof Link>;

/** Link con l'aspetto del bottone. */
export function ButtonLink({ variant, size, block, className, children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={classes({ variant, size, block }, className)} {...rest}>
      {children}
    </Link>
  );
}
