const PATHS = {
  mail: "M3 5h18v14H3z M3 6l9 7 9-7",
  key: "M8 19a4 4 0 1 1 0-8 4 4 0 0 1 0 8z M11 12l9-9 M17 6l3 3 M15 8l2 2",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z M8.5 12l2.5 2.5 4.5-5",
  alert: "M12 8v5 M12 16h.01 M12 3l10 18H2z",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  clock: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z M12 7v5l3 2",
  chart: "M4 20V4 M4 20h16 M8 16v-5 M12 16V8 M16 16v-3",
  ticket: "M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z M14 7v10",
  inbox: "M4 13l2-8h12l2 8 M4 13v6h16v-6 M4 13h5l1 2h4l1-2h5",
  layers: "M12 4l9 5-9 5-9-5z M3 14l9 5 9-5",
  star: "M12 4l2.5 5.2 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z",
  tag: "M3 12V4h8l10 10-8 8z M7.5 8.5h.01",
  play: "M8 5l11 7-11 7z",
} as const;

export function Icon({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
