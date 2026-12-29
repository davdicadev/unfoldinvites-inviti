import { cn } from "@/lib/cn";
import styles from "./Logo.module.css";

export type LogoProps = {
  /** Su fascia verde: wordmark bianco e lembo champagne. */
  onDark?: boolean;
  /** Badge "PRO" per l'area planner. */
  pro?: boolean;
  /** Badge "ADMIN" per il backoffice. */
  admin?: boolean;
  className?: string;
};

/** Busta con lembo champagne (su verde) o salvia (su chiaro) e wordmark "Unfold". */
export function Logo({ onDark, pro, admin, className }: LogoProps) {
  return (
    <span className={cn(styles.logo, onDark && styles.onDark, className)}>
      <svg width="26" height="26" viewBox="0 0 60 60" fill="none" aria-hidden="true">
        <path className={styles.flap} d="M8 26 L30 8 L52 26" strokeWidth="2" strokeLinejoin="round" />
        <rect x="8" y="26" width="44" height="28" stroke="currentColor" strokeWidth="2" />
        <path d="M8 26 L30 42 L52 26" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <span className={styles.word}>Unfold</span>
      {pro && <span className={styles.pro}>PRO</span>}
      {admin && <span className={styles.admin}>ADMIN</span>}
    </span>
  );
}
