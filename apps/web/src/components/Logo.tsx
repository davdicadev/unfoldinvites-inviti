import { Link } from "@/i18n/navigation";

export function Logo({ label }: { label: string }) {
  return (
    <Link href="/" className="logo" aria-label={label}>
      <svg width="24" height="24" viewBox="0 0 60 60" fill="none" aria-hidden="true">
        <path d="M8 26 L30 8 L52 26" stroke="#4F6B5A" strokeWidth="2.4" strokeLinejoin="round" />
        <rect x="8" y="26" width="44" height="28" stroke="currentColor" strokeWidth="2.4" />
        <path d="M8 26 L30 42 L52 26" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      </svg>
      <span>Unfold</span>
    </Link>
  );
}
