"use client";

/** Enlace que abre el selector de fecha del móvil o del navegador. */
export default function DateLink({ label, aria, min, className = "link", onPick }: {
  label: React.ReactNode; aria: string; min?: string; className?: string; onPick: (date: string) => void;
}) {
  return (
    <label className={`datelink ${className}`}>
      {label}
      <input type="date" aria-label={aria} min={min}
        onClick={(e) => {
          try { e.currentTarget.showPicker(); } catch { /* sin soporte: se abre el nativo al tocar */ }
        }}
        onChange={(e) => {
          const d = e.target.value;
          // Al teclear el año pasan valores a medias (0002-…): se ignoran.
          if (d >= (min ?? "2000-01-01")) onPick(d);
        }} />
    </label>
  );
}
