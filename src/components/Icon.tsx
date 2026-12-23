/** El único juego de iconos de la app: trazo 2, extremos redondos, 20 px. */
const PATHS = {
  back: "M12.5 4.5 7 10l5.5 5.5",
  next: "M7.5 4.5 13 10l-5.5 5.5",
  down: "M4.5 7.5 10 13l5.5-5.5",
  x: "M5 5l10 10M15 5 5 15",
  check: "M4 10.5 8.2 14.5 16 6",
  plus: "M10 4v12M4 10h12",
  minus: "M4 10h12",
} as const;

export default function Icon({ name, className }: { name: keyof typeof PATHS; className?: string }) {
  return (
    <svg className={`icon ${className ?? ""}`} width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} />
    </svg>
  );
}
