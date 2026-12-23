"use client";
import { ensureCurrentPlans } from "@/app/gym/sync";
import { useCallback, useEffect, useState } from "react";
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
  if (!now) return <main><Top title="Calendario" scene="calendario" /></main>;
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
          enterKeyHint="done"
        />
        <button className="btn cal" aria-label="Añadir">+</button>
      </form>
      <p className="muted hint">Empieza con una hora para crear un evento. Sin hora, se guarda como tarea del día.</p>

      <div className="section">Agenda</div>
      <div className="list">
        {error ? (
          <div className="empty">{error}</div>
        ) : events.length === 0 ? (
          <Empty kind="clock" area="calendario">Sin eventos {isToday ? "hoy" : "este día"}.</Empty>
        ) : (
          events.map((ev) => {
            const past = isToday && ev.end != null && ev.end < nowHHMM;
            const live = isToday && ev.start != null && ev.start <= nowHHMM && (ev.end ?? ev.start) >= nowHHMM;
            return (
              <div key={ev.id} className={`event ${past ? "past" : ""} ${live ? "live" : ""}`}>
                <button className="row ev-head" onClick={() => setOpen(open === ev.id ? null : ev.id)}>
                  <div className="time">
                    {ev.start ?? "Todo"}
                    <span>{ev.end ?? "el día"}</span>
                  </div>
                  <div className={`bar ${ev.area ?? "calendario"}`} />
                  <Thumb kind={artFor(ev.title, ev.area)} area={ev.area} />
                  <div className="grow">
                    <div className="title">{ev.title}</div>
                    {live && <div className="sub now">Ahora</div>}
                  </div>
                  <span className="muted">{open === ev.id ? "▾" : "▸"}</span>
                </button>
                {open === ev.id && <Subtasks event={ev} onDelete={() => removeEvent(ev)} />}
              </div>
            );
          })
        )}
      </div>

      <div className="section">Tareas {isToday ? "de hoy" : "del día"}</div>
      {areas.length === 0 ? (
        <div className="list"><Empty kind="star" area="calendario">Nada pendiente.</Empty></div>
      ) : (
        areas.map((a) => (
          <div key={a} className="group">
            <div className="glabel"><i className={`dot ${a}`} />{AREA_LABEL[a]}</div>
            <div className="list">
              {pending.filter((t) => group(t.area) === a).map((t) => (
                <div key={t.id} className={`row ${t.done ? "done" : ""}`}>
                  <button className={`check ${t.done ? "on" : ""} ${a}`} onClick={() => toggle(t)} aria-label="Tachar">
                    {t.done ? "✓" : ""}
                  </button>
                  <Thumb kind={artFor(t.title, t.area)} area={a} />
                  <div className="grow title">{t.title}</div>
                  <button className="del" onClick={() => remove(t)} aria-label="Borrar">×</button>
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
          <button key={k} className={`day ${k === value ? "on" : ""} ${k === today ? "today" : ""}`} onClick={() => onChange(k)}>
            <span>{d.toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "")}</span>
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
        <button key={t.id} className={`sub-row ${t.done ? "done" : ""}`} onClick={() => toggle(t)}>
          <span className={`check sm ${t.done ? "on" : ""}`}>{t.done ? "✓" : ""}</span>
          <span className="title">{t.title}</span>
        </button>
      ))}
      <form className="add sm" onSubmit={add}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Añadir subtarea" enterKeyHint="done" />
      </form>
      <button className="del small" onClick={onDelete}>Eliminar evento</button>
    </div>
  );
}
