import Icon from "@/components/Icon";

export default function WeekNav({ label, unit = "Semana", onPrev, onNext }: { label: string; unit?: "Semana" | "Mes"; onPrev: () => void; onNext?: () => void }) {
  return (
    <div className="weeknav">
      <button type="button" className="btn sec square" onClick={onPrev} aria-label={`${unit} anterior`}><Icon name="back" /></button>
      <b aria-live="polite">{label}</b>
      <button type="button" className="btn sec square" onClick={onNext} disabled={!onNext} aria-label={`${unit} siguiente`}><Icon name="next" /></button>
    </div>
  );
}
