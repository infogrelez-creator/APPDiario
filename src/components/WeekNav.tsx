import Icon from "@/components/Icon";

export default function WeekNav({ label, onPrev, onNext }: { label: string; onPrev: () => void; onNext: () => void }) {
  return (
    <div className="weeknav">
      <button type="button" className="btn sec square" onClick={onPrev} aria-label="Semana anterior"><Icon name="back" /></button>
      <b aria-live="polite">{label}</b>
      <button type="button" className="btn sec square" onClick={onNext} aria-label="Semana siguiente"><Icon name="next" /></button>
    </div>
  );
}
