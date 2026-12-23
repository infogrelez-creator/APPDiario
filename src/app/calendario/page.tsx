"use client";
import { ensureCurrentPlans } from "@/app/gym/sync";
import { useCallback, useEffect, useState } from "react";
import Check, { Mark } from "@/components/Check";
import Icon from "@/components/Icon";
import Top from "@/components/Top";
import Thumb, { Empty } from "@/components/art/Thumb";
import { artFor } from "@/lib/illustrate";
import { useNow } from "@/lib/useNow";
import { useTasks } from "@/lib/useTasks";
import { addMinutes, getStore, parseQuick } from "@/lib/store";
import type { CalEvent, Task } from "@/lib/supabase";

const iso = (d: Date) => d.toLocaleDateString("sv-SE");
const AREA_LABEL: Record<Task["area"], string> = { grelez: "Grelez", calendario: "Personal", personal: "Personal", gym: "Gym", frances: "Francés" };
/** Las antiguas tareas "calendario" se muestran como personales. */
const group = (a: Task["area"]) => (a === "calendario" ? "personal" : a);

export default function Page() {
  const now = useNow();
  if (!now) return <main><Top title="Calendario" scene="calendario" /><p className="empty">Cargando…</p></main>;
  return <Calendario today={iso(now)} />;
}

function Calendario({ today }: { today: string }) {
  const [date, setDate] = useState(today);
  const { tasks, add, toggle, remove } = useTasks(date);
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      await ensureCurrentPlans(today);
      setEvents(await (await getStore()).events(date));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [date, today]);

  useEffect(() => {
    let off = () => {};
    getStore().then((s) => {
      off = s.onTasksChange(loadEvents);
      loadEvents();
    });
    return () => off();
  }, [loadEvents]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const { start, title } = parseQuick(text);
    setText("");
    if (start) {
      await (await getStore()).addEvent({ title, date, start, end: addMinutes(start, 60), area: null });
      loadEvents();
    } else {
      add(title, "personal");
    }
  };

  const removeEvent = async (ev: CalEvent) => {
    setEvents((es) => es.filter((x) => x.id !== ev.id));
    await (await getStore()).deleteEvent(ev.id);
  };

  const pending = tasks.filter((t) => !t.parent_id);
  const areas = (["grelez", "personal", "gym", "frances"] as const).filter((a) => pending.some((t) => group(t.area) === a));
  const isToday = date === today;
  const nowHHMM = new Date().toTimeString().slice(0, 5);

  return (
    <main>
      <Top title="Calendario" scene="calendario" day={Number(date.slice(8))} />
      <DayStrip today={today} value={date} onChange={setDate} />

      <form className="add" onSubmit={submit}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="18:30 Reunión… o una tarea"
          aria-label="Nuevo evento o tarea"
          enterKeyHint="done"
        />
        <button className="btn square" aria-label="Añadir"><Icon name="plus" /></button>
      </form>
      <p className="hint">Empieza con una hora para crear un evento. Sin hora, se guarda como tarea del día.</p>

      <h2 className="section">Agenda</h2>
      <div className="list">
        {error ? (
          <p className="empty error-msg" role="alert">{error}</p>
        ) : events.length === 0 ? (
          <Empty kind="clock" area="calendario">Sin eventos {isToday ? "hoy" : "este día"}.</Empty>
        ) : (
          events.map((ev) => {
            const past = isToday && ev.end != null && ev.end < nowHHMM;
            const live = isToday && ev.start != null && ev.start <= nowHHMM && (ev.end ?? ev.start) >= nowHHMM;
            return (
              <div key={ev.id} className={`event ${past ? "past" : ""}`}>
                <button className="row" aria-expanded={open === ev.id} onClick={() => setOpen(open === ev.id ? null : ev.id)}>
                  <span className="time">
                    {ev.start ?? "Todo"}
                    <span>{ev.end ?? "el día"}</span>
                  </span>
                  <Thumb kind={artFor(ev.title, ev.area)} area={ev.area} />
                  <span className="grow">
                    <span className="title">{ev.title}</span>
                    {live && <span className="sub now">Ahora</span>}
                  </span>
                  <Icon name="down" className="chevron" />
                </button>
                {open === ev.id && <Subtasks event={ev} onDelete={() => removeEvent(ev)} />}
              </div>
            );
          })
        )}
      </div>

      <h2 className="section">Tareas {isToday ? "de hoy" : "del día"}</h2>
      {areas.length === 0 ? (
        <div className="list"><Empty kind="star" area="calendario">Nada pendiente.</Empty></div>
      ) : (
        areas.map((a) => (
          <div key={a} className="group">
            <h3 className="glabel">{AREA_LABEL[a]}</h3>
            <div className="list">
              {pending.filter((t) => group(t.area) === a).map((t) => (
                <div key={t.id} className={`row ${t.done ? "done" : ""}`}>
                  <Check on={t.done} label={`${t.done ? "Desmarcar" : "Tachar"}: ${t.title}`} onClick={() => toggle(t)} />
                  <Thumb kind={artFor(t.title, t.area)} area={a} />
                  <div className="grow title">{t.title}</div>
                  <button className="iconbtn" onClick={() => remove(t)} aria-label={`Borrar: ${t.title}`}><Icon name="x" /></button>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </main>
  );
}

function DayStrip({ today, value, onChange }: { today: string; value: string; onChange: (d: string) => void }) {
  const base = new Date(`${today}T12:00:00`);
  const days = Array.from({ length: 15 }, (_, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i - 1);
    return d;
  });
  return (
    <div className="strip">
      {days.map((d) => {
        const k = iso(d);
        return (
          <button key={k} className="day" aria-pressed={k === value} aria-current={k === today ? "date" : undefined}
            aria-label={d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })} onClick={() => onChange(k)}>
            <span>{k === today ? "Hoy" : d.toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "")}</span>
            <b>{d.getDate()}</b>
          </button>
        );
      })}
    </div>
  );
}

function Subtasks({ event, onDelete }: { event: CalEvent; onDelete: () => void }) {
  const [items, setItems] = useState<Task[]>([]);
  const [text, setText] = useState("");

  const load = useCallback(async () => setItems(await (await getStore()).subtasks(event.id)), [event.id]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load();
  }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    await (await getStore()).addTask({ title: text.trim(), area: "calendario", due_date: event.date, event_id: event.id });
    setText("");
    load();
  };
  const toggle = async (t: Task) => {
    setItems((xs) => xs.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)));
    await (await getStore()).updateTask(t.id, { done: !t.done });
  };

  const done = items.filter((i) => i.done).length;
  return (
    <div className="subs">
      {items.length > 0 && <div className="muted small">{done}/{items.length} hechas</div>}
      {items.map((t) => (
        <button key={t.id} className={`sub-row ${t.done ? "done" : ""}`} aria-pressed={t.done} onClick={() => toggle(t)}>
          <Mark on={t.done} />
          <span className="title">{t.title}</span>
        </button>
      ))}
      <form className="add tight" onSubmit={add}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Añadir subtarea" aria-label="Nueva subtarea" enterKeyHint="done" />
        <button className="btn sec square" aria-label="Añadir subtarea"><Icon name="plus" /></button>
      </form>
      <button className="link error-msg" onClick={onDelete}>Eliminar evento</button>
    </div>
  );
}
