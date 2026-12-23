"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Check from "@/components/Check";
import Icon from "@/components/Icon";
import Tabs from "@/components/Tabs";
import Top from "@/components/Top";
import WeekNav from "@/components/WeekNav";
import Thumb, { Empty } from "@/components/art/Thumb";
import { artFor } from "@/lib/illustrate";
import { useNow } from "@/lib/useNow";
import { addMinutes, getStore, parseQuick } from "@/lib/store";
import { addDays, weekStart } from "@/lib/gym";
import type { CalEvent, Goal, Task } from "@/lib/supabase";

type Tab = "tareas" | "objetivos";
const PERSONAL: Task["area"][] = ["personal", "calendario"];

export default function Page() {
  const now = useNow();
  return (
    <main>
      <Top title="Personal" scene="personal" />
      {!now && <p className="empty">Cargando…</p>}
      {now && (
        <Suspense>
          <Personal today={now.toLocaleDateString("sv-SE")} />
        </Suspense>
      )}
    </main>
  );
}

function Personal({ today }: { today: string }) {
  const [tab, setTab] = useState<Tab>((useSearchParams().get("tab") as Tab) || "tareas");
  return (
    <>
      <Tabs label="Apartados de Personal" options={[["tareas", "Tareas"], ["objetivos", "Objetivos"]]} value={tab} onChange={setTab} />
      {tab === "tareas" ? <Tareas today={today} /> : <Objetivos today={today} />}
    </>
  );
}

const dayLabel = (d: string, today: string) =>
  d === today ? "Hoy" : d === addDays(today, 1) ? "Mañana"
    : new Date(`${d}T12:00:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "short" });

/* ───────────────────────── TAREAS ───────────────────────── */

type Item = { kind: "task"; t: Task } | { kind: "event"; e: CalEvent };

function Tareas({ today }: { today: string }) {
  const [text, setText] = useState("");
  const [when, setWhen] = useState(today);
  const [days, setDays] = useState<{ date: string; items: Item[] }[]>([]);
  const [overdue, setOverdue] = useState<Task[]>([]);

  const horizon = addDays(today, 13);
  const load = useCallback(async () => {
    const s = await getStore();
    const [tasks, late, evs] = await Promise.all([
      s.tasksBetween(today, horizon, PERSONAL),
      s.tasksBetween(addDays(today, -60), addDays(today, -1), PERSONAL),
      // Eventos personales de la próxima semana (los de más adelante se ven en Calendario).
      Promise.all(Array.from({ length: 7 }, (_, i) => s.events(addDays(today, i)).catch(() => [] as CalEvent[]))),
    ]);
    const byDay = new Map<string, Item[]>();
    for (const e of evs.flat().filter((e) => e.area === "personal")) byDay.set(e.date, [...(byDay.get(e.date) ?? []), { kind: "event", e }]);
    for (const t of tasks) byDay.set(t.due_date!, [...(byDay.get(t.due_date!) ?? []), { kind: "task", t }]);
    setDays([...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, items]) => ({ date, items })));
    setOverdue(late.filter((t) => !t.done));
  }, [today, horizon]);

  useEffect(() => {
    let off = () => {};
    getStore().then((s) => {
      off = s.onTasksChange(load);
      load();
    });
    return () => off();
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const { start, title } = parseQuick(text);
    setText("");
    const s = await getStore();
    if (start) await s.addEvent({ title, date: when, start, end: addMinutes(start, 60), area: "personal" });
    else await s.addTask({ title, area: "personal", due_date: when });
    load();
  };

  const toggle = async (t: Task) => {
    await (await getStore()).updateTask(t.id, { done: !t.done });
    load();
  };
  const remove = async (it: Item) => {
    const s = await getStore();
    if (it.kind === "task") await s.deleteTask(it.t.id);
    else await s.deleteEvent(it.e.id);
    load();
  };

  const chips = [today, addDays(today, 1), addDays(today, 2)];
  return (
    <>
      <form className="add" onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Comprar regalo… o 18:00 Dentista" aria-label="Nueva tarea o evento" enterKeyHint="done" />
        <button className="btn square" aria-label="Añadir"><Icon name="plus" /></button>
      </form>
      <div className="chips" role="group" aria-label="Para qué día">
        {chips.map((d) => (
          <button key={d} type="button" className="chip" aria-pressed={when === d} onClick={() => setWhen(d)}>
            {dayLabel(d, today).replace(/^\w/, (c) => c.toUpperCase()).split(",")[0]}
          </button>
        ))}
        <label className={`chip datechip ${!chips.includes(when) ? "on" : ""}`}>
          {!chips.includes(when) ? new Date(`${when}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "Otro día"}
          <input type="date" aria-label="Otro día" value={when} min={today} onChange={(e) => e.target.value && setWhen(e.target.value)} />
        </label>
      </div>
      <p className="hint">Con hora se crea un evento en tu calendario. Sin hora, una tarea de ese día.</p>

      {overdue.length > 0 && (
        <>
          <h2 className="section">Atrasadas</h2>
          <div className="list">
            {overdue.map((t) => <TaskRow key={t.id} t={t} sub={dayLabel(t.due_date!, today)} onToggle={() => toggle(t)} onDelete={() => remove({ kind: "task", t })} />)}
          </div>
        </>
      )}

      {days.length === 0 && overdue.length === 0 && (
        <div className="list"><Empty kind="mountain" area="personal">Nada pendiente en las próximas dos semanas.</Empty></div>
      )}

      {days.map(({ date, items }) => (
        <div key={date}>
          <h2 className="section">{dayLabel(date, today).replace(/^\w/, (c) => c.toUpperCase())}</h2>
          <div className="list">
            {items
              .sort((a, b) => (a.kind === "event" ? a.e.start ?? "" : "99") .localeCompare(b.kind === "event" ? b.e.start ?? "" : "99"))
              .map((it) =>
                it.kind === "task" ? (
                  <TaskRow key={it.t.id} t={it.t} onToggle={() => toggle(it.t)} onDelete={() => remove(it)} />
                ) : (
                  <div key={it.e.id} className="row">
                    <div className="time">{it.e.start}</div>
                    <Thumb kind={artFor(it.e.title, "personal")} area="personal" />
                    <div className="grow title">{it.e.title}</div>
                    <button className="iconbtn" onClick={() => remove(it)} aria-label={`Borrar: ${it.e.title}`}><Icon name="x" /></button>
                  </div>
                ),
              )}
          </div>
        </div>
      ))}
    </>
  );
}

function TaskRow({ t, sub, onToggle, onDelete }: { t: Task; sub?: string; onToggle: () => void; onDelete: () => void }) {
  return (
    <div className={`row ${t.done ? "done" : ""}`}>
      <Check on={t.done} label={`${t.done ? "Desmarcar" : "Tachar"}: ${t.title}`} onClick={onToggle} />
      <Thumb kind={artFor(t.title, "personal")} area="personal" />
      <div className="grow">
        <div className="title">{t.title}</div>
        {sub && <div className="sub">{sub}</div>}
      </div>
      <button className="iconbtn" onClick={onDelete} aria-label={`Borrar: ${t.title}`}><Icon name="x" /></button>
    </div>
  );
}

/* ───────────────────────── OBJETIVOS ───────────────────────── */

function Objetivos({ today }: { today: string }) {
  const [ws, setWs] = useState(weekStart(today));
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [prevOpen, setPrevOpen] = useState<Goal[]>([]);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState(1);

  const load = useCallback(async () => {
    const s = await getStore();
    const [g, prev] = await Promise.all([s.goals(ws), s.goals(addDays(ws, -7))]);
    setGoals(g);
    setPrevOpen(prev.filter((p) => p.progress < p.target && !g.some((x) => x.title === p.title)));
  }, [ws]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load();
  }, [load]);

  const save = async (g: Goal | (Omit<Goal, "id" | "created_at"> & { id?: string })) => {
    await (await getStore()).saveGoal(g);
    load();
  };
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    save({ week_start: ws, title: title.trim(), target, progress: 0 });
    setTitle("");
    setTarget(1);
  };
  const bump = (g: Goal, d: number) => save({ ...g, progress: Math.max(0, Math.min(g.target, g.progress + d)) });
  const carryOver = async () => {
    const s = await getStore();
    for (const p of prevOpen) await s.saveGoal({ week_start: ws, title: p.title, target: p.target, progress: 0 });
    load();
  };

  const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
  const isPast = addDays(ws, 6) < today;
  const doneCount = goals?.filter((g) => g.progress >= g.target).length ?? 0;
  const daysLeft = Math.max(0, Math.round((new Date(`${addDays(ws, 6)}T12:00:00`).getTime() - new Date(`${today}T12:00:00`).getTime()) / 864e5) + 1);

  return (
    <>
      <WeekNav
        label={ws === weekStart(today) ? "Esta semana" : `${fmt(ws)} – ${fmt(addDays(ws, 6))}`}
        onPrev={() => setWs(addDays(ws, -7))}
        onNext={() => setWs(addDays(ws, 7))}
      />

      {goals && goals.length > 0 && (
        <div className="stats two-up">
          <div><b>{doneCount}/{goals.length}</b><span>objetivos cumplidos</span></div>
          {!isPast && ws <= today && <div><b>{daysLeft}</b><span>{daysLeft === 1 ? "día queda" : "días quedan"}</span></div>}
        </div>
      )}

      {!isPast && (
        <form onSubmit={add}>
          <div className="add">
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nuevo objetivo (p. ej. Leer 30 min)" aria-label="Nuevo objetivo" enterKeyHint="done" />
            <button className="btn square" aria-label="Añadir objetivo"><Icon name="plus" /></button>
          </div>
          <div className="chips" role="group" aria-label="Veces en la semana">
            <span className="hint full">Veces en la semana:</span>
            {[1, 2, 3, 5, 7].map((n) => (
              <button key={n} type="button" className="chip" aria-pressed={target === n} onClick={() => setTarget(n)}>{n}</button>
            ))}
          </div>
        </form>
      )}

      {prevOpen.length > 0 && !isPast && (
        <button className="btn sec block" style={{ marginBottom: 12 }} onClick={carryOver}>
          Traer {prevOpen.length} objetivo{prevOpen.length > 1 ? "s" : ""} sin cumplir de la semana pasada
        </button>
      )}

      <div className="list">
        {goals === null ? <p className="empty">Cargando…</p> : goals.length === 0 ? (
          <Empty kind="star" area="personal">{isPast ? "No hubo objetivos esa semana." : "Ponte 3-5 objetivos para esta semana."}</Empty>
        ) : goals.map((g) => {
          const ok = g.progress >= g.target;
          return (
            <div key={g.id} className={`goal ${ok ? "ok" : ""}`}>
              <div className="row">
                {g.target === 1 ? (
                  <Check on={ok} label={`Cumplido: ${g.title}`} onClick={() => bump(g, ok ? -1 : 1)} />
                ) : (
                  <button className="gcount" onClick={() => bump(g, 1)} disabled={ok} aria-label={`Sumar una vez: ${g.title}`}>+1</button>
                )}
                <Thumb kind={artFor(g.title, "personal")} area="personal" />
                <div className="grow">
                  <div className="title">{g.title}</div>
                  {g.target > 1 && <div className="sub">{g.progress}/{g.target} veces</div>}
                  {g.target > 1 && g.progress > 0 && <button className="link" onClick={() => bump(g, -1)}>Deshacer</button>}
                </div>
                <button className="iconbtn" onClick={async () => { await (await getStore()).deleteGoal(g.id); load(); }} aria-label={`Borrar: ${g.title}`}><Icon name="x" /></button>
              </div>
              {g.target > 1 && <div className="gbar"><div style={{ width: `${(g.progress / g.target) * 100}%` }} /></div>}
            </div>
          );
        })}
      </div>
    </>
  );
}
