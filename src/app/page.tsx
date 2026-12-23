"use client";
import { ensureCurrentPlans } from "@/app/gym/sync";
import Link from "next/link";
import { useEffect, useState } from "react";
import Landscape, { type Moment } from "@/components/art/Landscape";
import Scene from "@/components/art/Scene";
import Icon from "@/components/Icon";
import TaskRow, { sectionLink } from "@/components/TaskRow";
import Thumb, { Empty } from "@/components/art/Thumb";
import { addDays } from "@/lib/gym";
import { artFor } from "@/lib/illustrate";
import { getStore, sortTasks } from "@/lib/store";
import type { CalEvent, Task } from "@/lib/supabase";
import { useTasks } from "@/lib/useTasks";
import { useNow } from "@/lib/useNow";

const AREAS = [
  { key: "grelez", label: "Grelez", href: "/grelez" },
  { key: "calendario", label: "Calendario", href: "/calendario" },
  { key: "personal", label: "Personal", href: "/personal" },
  { key: "gym", label: "Gym", href: "/gym" },
  { key: "frances", label: "Francés", href: "/frances" },
] as const;

const GREETING: Record<Moment, string> = { dia: "Buenos días", tarde: "Buenas tardes", noche: "Buenas noches" };
function momentOf(now: Date): Moment {
  const h = now.getHours();
  return h < 6 ? "noche" : h < 13 ? "dia" : h < 20 ? "tarde" : "noche";
}

/** Citas de un día. null mientras cargan; si el calendario falla, la portada sigue con las tareas. */
function useEvents(day: string | undefined) {
  const [events, setEvents] = useState<CalEvent[] | null>(null);
  useEffect(() => {
    if (!day) return;
    let alive = true;
    let off = () => {};
    getStore().then((s) => {
      const load = () => s.events(day).catch(() => [] as CalEvent[]).then((es) => { if (alive) setEvents(es); });
      if (!alive) return;
      off = s.onTasksChange(load);
      load();
    });
    return () => { alive = false; off(); };
  }, [day]);
  return events;
}

/**
 * Atrasadas tachadas hoy. Al tacharlas dejan de salir entre las tareas del día, así que se
 * apunta cuáles estaban pendientes para que sigan contando como hechas (y la niebla baje).
 */
function useLateDone(day: string | undefined, tasks: Task[]) {
  const [done, setDone] = useState<string[] | null>(null);
  useEffect(() => {
    if (!day) return;
    let alive = true;
    getStore().then(async (s) => {
      const late = await s.tasksBetween(addDays(day, -60), addDays(day, -1)).catch(() => [] as Task[]);
      const key = "diaadia:atrasadas";
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as { day: string; ids: string[] } | null;
      const ids = new Set(saved?.day === day ? saved.ids : []);
      late.filter((t) => !t.done && !t.parent_id).forEach((t) => ids.add(t.id));
      localStorage.setItem(key, JSON.stringify({ day, ids: [...ids] }));
      if (alive) setDone(late.filter((t) => t.done && ids.has(t.id)).map((t) => t.id));
    });
    return () => { alive = false; };
  }, [day, tasks]);
  return done;
}

/** La niebla arranca donde estaba la última vez y se desplaza hasta donde toca. */
function useFog(target: number | null) {
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    if (target === null) return;
    const saved = sessionStorage.getItem("diaadia:niebla");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const settle = () => {
      sessionStorage.setItem("diaadia:niebla", String(target));
      setShown(target);
    };
    frame = requestAnimationFrame(() => {
      if (still || saved === null || Number(saved) === target) return settle();
      setShown((s) => s ?? Number(saved));
      frame = requestAnimationFrame(() => { frame = requestAnimationFrame(settle); });
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

// Las antiguas tareas sueltas del calendario cuentan como personales.
const home = (area: Task["area"]) => (area === "calendario" ? "personal" : area);

/** En móvil la lista de hoy enseña esto de entrada; el resto queda tras "Ver las N de hoy". */
const FIRST_TASKS = 3;
const FIRST_ROWS = 4;

/** Filas que se ven sin desplegar: la primera cita, las primeras tareas y, si faltan, más citas. */
function firstRows(events: CalEvent[], tasks: Task[], ticked: Record<string, Task>) {
  const ids = new Set<string>(events.slice(0, 1).map((e) => e.id));
  let undone = 0;
  for (const t of tasks) if (t.done ? t.id in ticked : undone++ < FIRST_TASKS) ids.add(t.id);
  for (const e of events.slice(1)) if (ids.size < FIRST_ROWS) ids.add(e.id);
  // Un botón para una sola fila no compensa.
  if (events.length + tasks.length - ids.size === 1) [...events, ...tasks].forEach((x) => ids.add(x.id));
  return ids;
}

export default function Home() {
  const { tasks, loading, toggle, remove, postpone } = useTasks();
  const now = useNow();
  // Asegura que el plan de gym de esta semana existe y está en el calendario.
  const day = now?.toLocaleDateString("sv-SE");
  useEffect(() => {
    if (day) ensureCurrentPlans(day);
  }, [day]);
  const events = useEvents(day);
  const lateDone = useLateDone(day, tasks);
  // Tareas tachadas o destachadas en esta visita: siguen en su sitio aunque, al estar atrasadas,
  // ya no vengan con las del día.
  // Las dos cosas caducan al cambiar de día.
  const [tick, setTick] = useState<{ day?: string; tasks: Record<string, Task> }>({ tasks: {} });
  const ticked = tick.day === day ? tick.tasks : {};
  const [allDay, setAllDay] = useState<string | null>(null);
  const all = allDay !== null && allDay === day;
  const ready = now !== null && !loading && events !== null && lateDone !== null;
  const hhmm = now?.toTimeString().slice(0, 5) ?? "";

  const fresh = new Set(tasks.map((t) => t.id));
  const top = sortTasks([...tasks, ...Object.values(ticked).filter((t) => !fresh.has(t.id))]).filter((t) => !t.parent_id);
  const total = new Set([...top.map((t) => t.id), ...(lateDone ?? [])]).size;
  const left = top.filter((t) => !t.done).length;
  const fog = useFog(ready ? (total ? left / total : 0) : null);
  const counter = !ready || !total ? "\u00a0"
    : left === 0 ? "Tareas hechas. Día despejado."
    : `${total - left} de ${total} ${total === 1 ? "tarea hecha" : "tareas hechas"}`;

  const toggleTask = (t: Task) => {
    setTick({ day, tasks: { ...ticked, [t.id]: { ...t, done: !t.done } } });
    toggle(t);
  };
  const forget = (id: string) => setTick({ day, tasks: Object.fromEntries(Object.entries(ticked).filter(([k]) => k !== id)) });

  // El entreno ya sale como tarea: su cita en el calendario no se repite.
  const gymTask = top.some((t) => t.area === "gym");
  const upcoming = (events ?? []).filter((e) => (e.end ?? e.start ?? "99") >= hhmm);
  const listed = upcoming.filter((e) => !(e.area === "gym" && gymTask));
  const next = listed.find((e) => e.start);
  const agenda = next ? [next, ...listed.filter((e) => e !== next)] : listed;
  // Las que ya estaban hechas al llegar no salen.
  // Las atrasadas van primero, tachadas o no, para que no cambien de sitio.
  const isLate = (t: Task) => !!t.due_date && t.due_date < day!;
  const list = top.filter((t) => !t.done || t.id in ticked).sort((a, b) => Number(isLate(b)) - Number(isLate(a)));
  const rows = agenda.length + list.length;
  const first = firstRows(agenda, list, ticked);
  const extra = (id: string) => (first.has(id) ? "" : "extra");

  const citas = upcoming.filter((e) => e.area !== "gym").length;
  const countLabel = (key: string) => {
    if (key === "calendario") {
      if (citas) return `${citas} cita${citas > 1 ? "s" : ""}`;
      return events?.some((e) => e.area !== "gym") ? "Sin más citas" : "Sin citas";
    }
    const n = top.filter((t) => !t.done && home(t.area) === key).length;
    return n ? `${n} pendiente${n > 1 ? "s" : ""}` : "Al día";
  };
  const raw = now?.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  const date = raw ? raw[0].toUpperCase() + raw.slice(1) : "\u00a0";
  const moment = now ? momentOf(now) : null;

  return (
    <main className="home">
      <header className={`hello ${moment ?? "espera"}`}>
        <Landscape moment={moment} fog={fog} />
        <div className="hello-text">
          <p>{date}</p>
          <h1>{moment ? `${GREETING[moment]}, Pedro` : "Hola, Pedro"}</h1>
          <p className="counter" role="status">{counter}</p>
        </div>
      </header>
      <div className="cols">
        <section aria-labelledby="hoy">
          <h2 id="hoy" className="section">Hoy</h2>
          {!ready ? (
            <p className="empty">Cargando…</p>
          ) : rows === 0 ? (
            <div className="list"><Empty kind="mountain" area="calendario">Hoy no te queda nada.</Empty></div>
          ) : (
            <div className={`list today ${all ? "all" : ""}`}>
              {agenda.map((e) => (
                <Link key={e.id} href="/calendario" className={`row lrow ${extra(e.id)}`}>
                  <span className={`lead hour ${e === next ? "next" : ""}`}>
                    {e.start ?? <>Todo<small>el día</small></>}
                  </span>
                  <Thumb kind={artFor(e.title, e.area)} area={e.area} />
                  <span className="grow">
                    <span className="title">{e.title}</span>
                    {e === next && <span className={`sub ${e.start! <= hhmm ? "now" : ""}`}>{e.start! <= hhmm ? "Ahora" : "Lo próximo"}</span>}
                  </span>
                  <Icon name="next" className="chevron" />
                </Link>
              ))}
              {list.map((t) => (
                <TaskRow
                  key={t.id}
                  task={t}
                  area={home(t.area)}
                  className={extra(t.id)}
                  meta={isLate(t) ? <span className="sub"><span className="tag late">atrasada</span></span> : null}
                  onToggle={() => toggleTask(t)}
                  onDelete={() => { forget(t.id); remove(t); }}
                  onPostpone={() => { forget(t.id); postpone(t); }}
                  {...sectionLink(t.area)}
                />
              ))}
              {first.size < rows && (
                <button type="button" className="more" aria-expanded={all} onClick={() => setAllDay(all ? null : day!)}>
                  {all ? "Ver menos" : `Ver las ${rows} de hoy`}
                </button>
              )}
            </div>
          )}
        </section>
        <nav className="grid" aria-label="Secciones">
          {AREAS.map((a) => (
            <Link key={a.key} href={a.href} className={`tile a-${a.key} ${a.key}`}>
              <Scene name={a.key} day={now?.getDate()} />
              <span className="label">
                <span className="name">{a.label}</span>
                <span className="count">{ready ? countLabel(a.key) : "\u00a0"}</span>
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
