"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mark } from "@/components/Check";
import Icon from "@/components/Icon";
import TaskRow, { sectionLink } from "@/components/TaskRow";
import Thumb, { Empty } from "@/components/art/Thumb";
import { artFor } from "@/lib/illustrate";
import { getStore } from "@/lib/store";
import { useTasks } from "@/lib/useTasks";
import type { CalEvent, Task } from "@/lib/supabase";
import { useAutosave } from "./useAutosave";

const AREAS = ["grelez", "personal", "gym", "frances"] as const;
/** Las antiguas tareas "calendario" se muestran como personales. */
const group = (a: Task["area"]) => (a === "calendario" ? "personal" : a);
/** Filas a la vista antes de "Ver las…", para que la página no se haga larga. */
const SHOWN = 5;

/** Una página de la agenda: citas, tareas y nota de un día. */
export default function DayPage({ date, today, version }: { date: string; today: string; version: number }) {
  const { tasks, loading, toggle, remove, postpone } = useTasks(date);
  const [events, setEvents] = useState<CalEvent[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [all, setAll] = useState(false);

  const load = useCallback(async () => {
    try {
      setEvents(await (await getStore()).events(date));
      setError(null);
    } catch (e) {
      setEvents([]);
      setError((e as Error).message);
    }
  }, [date]);

  useEffect(() => {
    let off = () => {};
    let gone = false;
    getStore().then((s) => {
      if (gone) return;
      off = s.onTasksChange(load);
      load();
    });
    return () => {
      gone = true;
      off();
    };
  }, [load, version]);

  const removeEvent = async (ev: CalEvent) => {
    setEvents((es) => es?.filter((x) => x.id !== ev.id) ?? null);
    await (await getStore()).deleteEvent(ev.id);
  };
  const undate = async (t: Task) => {
    await (await getStore()).updateTask(t.id, { due_date: null, priority: null, priority_reason: null });
  };

  if (loading || !events) return <div className="list"><p className="empty">Cargando…</p></div>;

  const isToday = date === today;
  const nowHHMM = new Date().toTimeString().slice(0, 5);
  const late = (t: Task) => !t.done && !!t.due_date && t.due_date < today;
  // Las atrasadas solo salen en la página de hoy: repetidas en cada día no dirían nada.
  const list = tasks
    .filter((t) => !t.parent_id && (isToday || t.due_date === date))
    .sort((a, b) => Number(late(b)) - Number(late(a)) || AREAS.indexOf(group(a.area)) - AREAS.indexOf(group(b.area)));

  const rows = [
    ...events.map((ev) => {
      const past = date < today || (isToday && ev.end != null && ev.end < nowHHMM);
      const live = isToday && ev.start != null && ev.start <= nowHHMM && (ev.end ?? ev.start) >= nowHHMM;
      return (
        <div key={ev.id} className={`event ${past ? "past" : ""}`}>
          <button className="row lrow" aria-expanded={open === ev.id} onClick={() => setOpen(open === ev.id ? null : ev.id)}>
            <span className="lead hour">
              {ev.start ?? "Todo"}
              <small>{ev.end ?? "el día"}</small>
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
    }),
    ...list.map((t) => (
      <TaskRow key={t.id} task={t} area={group(t.area)} onToggle={() => toggle(t)} onDelete={() => remove(t)}
        meta={late(t) ? <span className="sub"><span className="tag late">atrasada</span></span> : null}
        actions={!t.done && ["grelez", "personal"].includes(group(t.area))
          ? <button type="button" className="link" onClick={() => undate(t)}>Quitar fecha</button> : null}
        onPostpone={() => postpone(t)} {...sectionLink(t.area)} />
    )),
  ];
  const cut = !all && rows.length > SHOWN + 1;

  return (
    <div className="list">
      {error && <p className="empty error-msg" role="alert">{error}</p>}
      {rows.length === 0 && !error && <Empty kind="clock" area="calendario">Nada apuntado {isToday ? "para hoy" : "este día"}.</Empty>}
      {cut ? rows.slice(0, SHOWN) : rows}
      {cut && <button type="button" className="more" onClick={() => setAll(true)}>Ver las {rows.length} de este día</button>}
      <DayNote date={date} />
    </div>
  );
}

/** Nota del día: se escribe directamente en la página y se guarda sola. */
function DayNote({ date }: { date: string }) {
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  const { change, flush } = useAutosave(async (text) => {
    if (!note) return;
    const s = await getStore();
    if (text.trim()) await s.saveNote({ id: note.id, text, date });
    else await s.deleteNote(note.id);
  });

  useEffect(() => {
    let gone = false;
    getStore().then((s) => s.dayNote(date)).catch(() => null).then((n) => {
      if (!gone) setNote({ id: n?.id ?? crypto.randomUUID(), text: n?.text ?? "" });
    });
    return () => { gone = true; };
  }, [date]);

  const text = note?.text ?? "";
  useEffect(() => {
    // Crece con lo escrito, de dos líneas a ocho.
    const el = ref.current!;
    el.style.height = "auto";
    el.style.height = `${Math.max(56, el.scrollHeight)}px`;
  }, [text]);

  return (
    <div className="daynote">
      <textarea ref={ref} className="paper" rows={2} value={text} disabled={!note} placeholder="Notas de este día" aria-label="Notas de este día"
        onChange={(e) => {
          setNote({ ...note!, text: e.target.value });
          change(e.target.value);
        }}
        onBlur={flush} />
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
