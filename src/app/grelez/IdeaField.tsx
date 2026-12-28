"use client";
import { useDictation } from "@/lib/useDictation";
import "./skills.css";

/** Campo para contar una idea hablando o escribiendo. */
export default function IdeaField({ label, value, onChange, placeholder, children }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string;
  /** Botón que va al lado de "Dictar"; recibe si se está escuchando. */
  children?: (listening: boolean) => React.ReactNode;
}) {
  const { listening, problem, start, stop } = useDictation(value, onChange);
  return (
    <>
      <label className="field">
        <span>{label}</span>
        <textarea className="idea-text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} readOnly={listening} />
      </label>
      <p className={`hint ${problem ? "error-msg" : ""}`} role="status">{listening ? "Escuchando. Habla con calma: el texto va saliendo arriba." : problem}</p>
      <div className="idea-btns">
        <button type="button" className={`btn sec ${listening ? "listening" : ""}`} onClick={listening ? stop : start}>
          {listening ? "Parar" : "Dictar"}
        </button>
        {children?.(listening)}
      </div>
    </>
  );
}
