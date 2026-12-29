/** Barretta di avanzamento (SVG: niente style=""). Il valore è già scritto accanto: è solo un disegno. */
export function Meter({ value, max, className }: { value: number; max: number; className?: string }) {
  const w = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <svg className={className} viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
      <rect width="100" height="6" data-part="track" />
      <rect width={w} height="6" data-part="bar" />
    </svg>
  );
}
