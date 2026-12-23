import Icon from "@/components/Icon";

/** Casilla redonda con una zona de toque de 44 px. */
export default function Check({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" className="check" aria-pressed={on} aria-label={label} onClick={onClick}>
      <Mark on={on} />
    </button>
  );
}

/** Solo el dibujo de la casilla, para cuando quien se pulsa es la fila entera. */
export function Mark({ on }: { on: boolean }) {
  return <span className={`mark ${on ? "on" : ""}`}>{on && <Icon name="check" />}</span>;
}
