import type { ComponentProps, ElementType } from "react";
import { cn } from "@/lib/cn";
import styles from "./Card.module.css";

export type CardProps = ComponentProps<"div"> & {
  as?: ElementType;
  /** "plain": bordo sottile. "raised": ombra e raggio ampio (es. card di accesso). "row": riga dell'editor. */
  variant?: "plain" | "raised" | "row";
  padded?: boolean;
};

export function Card({ as: Tag = "div", variant = "plain", padded = variant !== "row", className, ...rest }: CardProps) {
  return (
    <Tag
      className={cn(
        styles.card,
        variant === "raised" && styles.raised,
        variant === "row" && styles.row,
        padded && styles.padded,
        className,
      )}
      {...rest}
    />
  );
}
