"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { ensureCurrentPlans } from "@/app/gym/sync";
import Icon from "@/components/Icon";
import Top from "@/components/Top";
import { addDays } from "@/lib/gym";
import { addMinutes, getStore, parseQuick, quickHint } from "@/lib/store";
import { useNow } from "@/lib/useNow";
import Days from "./Days";
import Notes from "./Notes";
import Undated from "./Undated";
import "./agenda.css";

const iso = (d: Date) => d.toLocaleDateString("sv-SE");
/** Días que se pueden pasar con el dedo; más allá se llega con "Otro día". */
const SPAN = 21;

export default function Page() {
  const now = useNow();
  if (!now) return <main><Top title="Calendario" scene="calendario" /><p className="empty">Cargando…</p></main>;
  return <Agenda today={iso(now)} />;
}

function Agenda({ today }: { today: string }) {
  const [date, setDate] = useState(today);
  const [from, setFrom] = useState(addDays(today, -1));
  const days = useMemo(() => Array.from({ length: SPAN }, (_, i) => addDays(from, i)), [from]);
  const [text, setText] = useState("");
  const [undated, setUndated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [undatedVersion, setUndatedVersion] = useState(0);
  const field = useRef<HTMLInputElement>(null);

  // El plan de Gym de la semana crea sus citas: al terminar, se recargan las páginas.
  useEffect(() => {
    ensureCurrentPlans(today).then(() => setVersion((v) => v + 1));
  }, [today]);

  const go = (d: string) => {
    setDate(d);
    if (!text.trim()) setUndated(false); // se está mirando un día: lo siguiente se apunta ahí
  };
  const jump = (d: string) => {
    if (!days.includes(d)) setFrom(addDays(d, -1));
    go(d);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = text.trim();
    if (!raw) return;
    setText("");
    setError(null);
    try {
      const s = await getStore();
      const { start, title } = parseQuick(raw);
      if (undated) {
        await s.addTask({ title: raw, area: "personal", due_date: null });
        setUndatedVersion((v) => v + 1);
      } else {
        if (start) await s.addEvent({ title, date, start, end: addMinutes(start, 60), area: null });
        else await s.addTask({ title, area: "personal", due_date: date });
        setVersion((v) => v + 1);
      }
    } catch (err) {
      setText(raw); // que no se pierda lo escrito
      setError((err as Error).message);
    }
  };

  const dayName = date === today ? "Hoy" : new Date(`${date}T12:00:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric" }).replace(/^\w/, (c) => c.toUpperCase());

  return (
    <main>
      <Top title="Calendario" scene="calendario" day={Number(date.slice(8))} />
      <Days days={days} today={today} value={date} version={version} onChange={go} onJump={jump}>
        <form className="add" onSubmit={submit}>
          <input
            ref={field}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={undated ? "Algo que tiene que pasar" : "18:30 Reunión… o una tarea"}
            aria-label={undated ? "Nueva tarea sin fecha" : "Nuevo evento o tarea"}
            enterKeyHint="done"
          />
          <button className="btn square" aria-label="Añadir"><Icon name="plus" /></button>
        </form>
        {(text.trim() || undated) && (
          <div className="chips" role="group" aria-label="Dónde apuntarlo">
            <button type="button" className="chip" aria-pressed={!undated} onClick={() => setUndated(false)}>{dayName}</button>
            <button type="button" className="chip" aria-pressed={undated} onClick={() => setUndated(true)}>Sin fecha</button>
          </div>
        )}
        {error && <p className="hint error-msg" role="alert">{error}</p>}
        <p className="hint" aria-live="polite">
          {!text.trim() ? null : undated ? "Se guarda sin día, en Sin fecha" : quickHint(text, date, today)}
        </p>
      </Days>
      <Undated today={today} version={undatedVersion} onAdd={() => {
        setUndated(true);
        field.current?.focus();
      }} />
      <Notes />
    </main>
  );
}
