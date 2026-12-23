"use client";
import { ensureCurrentPlans } from "@/app/gym/sync";
import Link from "next/link";
import { useEffect, useState } from "react";
import Landscape, { type Moment } from "@/components/art/Landscape";
import Scene from "@/components/art/Scene";
import Thumb, { Empty } from "@/components/art/Thumb";
import { addDays } from "@/lib/gym";
import { artFor } from "@/lib/illustrate";
import { getStore } from "@/lib/store";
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
  const [count, setCount] = useState<number | null>(null);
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
      if (alive) setCount(late.filter((t) => t.done && ids.has(t.id)).length);
    });
    return () => { alive = false; };
  }, [day, tasks]);
  return count;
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

type Item = { id: string; title: string; area: Task["area"] | null; time: string | null; href: string };

// Las antiguas tareas sueltas del calendario cuentan como personales.
const home = (area: Task["area"]) => (area === "calendario" ? "personal" : area);

export default function Home() {
  const { tasks, loading } = useTasks();
  const now = useNow();
  // Asegura que el plan de gym de esta semana existe y está en el calendario.
  const day = now?.toLocaleDateString("sv-SE");
  useEffect(() => {
    if (day) ensureCurrentPlans(day);
  }, [day]);
  const events = useEvents(day);
  const lateDone = useLateDone(day, tasks);
  const ready = now !== null && !loading && events !== null && lateDone !== null;
  const hhmm = now?.toTimeString().slice(0, 5) ?? "";

  const top = tasks.filter((t) => !t.parent_id);
  const total = top.length + (lateDone ?? 0);
  const left = top.filter((t) => !t.done).length;
  const fog = useFog(ready ? (total ? left / total : 0) : null);
  const counter = !ready || !total ? "\u00a0"
    : left === 0 ? "Tareas hechas. Día despejado."
    : `${total - left} de ${total} ${total === 1 ? "tarea hecha" : "tareas hechas"}`;

  // El entreno ya sale como tarea: su cita en el calendario no se repite.
  const gymTask = tasks.some((t) => t.area === "gym");
  const upcoming = (events ?? []).filter((e) => (e.end ?? e.start ?? "99") >= hhmm);
  const gymToday = tasks.filter((t) => t.area === "gym" && t.due_date === day);
  const gymDone = gymToday.length > 0 && gymToday.every((t) => t.done);
  const next = upcoming.find((e) => e.start && !(e.area === "gym" && gymDone));
  const items: Item[] = [
    ...upcoming
      .filter((e) => !(e.area === "gym" && gymTask))
      .map((e) => ({ id: e.id, title: e.title, area: e.area, time: e.start ?? "Todo el día", href: "/calendario" })),
    ...top
      .filter((t) => !t.done)
      .map((t) => ({ id: t.id, title: t.title, area: home(t.area), time: null, href: `/${home(t.area)}` })),
  ];
  // Calendario cuenta todo lo de hoy.
  const pending = (area: string) => items.filter((x) => area === "calendario" || x.area === area).length;
  const countLabel = (n: number) => (n ? `${n} pendiente${n > 1 ? "s" : ""}` : "Al día");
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
        <div>
          {ready && next && (
            <Link href="/calendario" className="next">
              <span className="next-label">{next.start! <= hhmm ? "Ahora" : "Lo próximo"}</span>
              <b>{next.start}</b>
              <span className="title">{next.title}</span>
            </Link>
          )}
          <nav className="grid" aria-label="Secciones">
            {AREAS.map((a) => (
              <Link key={a.key} href={a.href} className={`tile a-${a.key} ${a.key}`}>
                <Scene name={a.key} day={now?.getDate()} />
                <span className="label">
                  <span className="name">{a.label}</span>
                  <span className="count">{ready ? countLabel(pending(a.key)) : "\u00a0"}</span>
                </span>
              </Link>
            ))}
          </nav>
        </div>
        <section aria-labelledby="hoy">
          <h2 id="hoy" className="section">Lo que te queda hoy</h2>
          {!ready ? (
            <p className="empty">Cargando…</p>
          ) : items.length === 0 ? (
            <div className="list"><Empty kind="mountain" area="calendario">Hoy no te queda nada.</Empty></div>
          ) : (
            <ul className="todo">
              {items.map((x) => (
                <li key={x.id}>
                  <Link href={x.href} className="todo-card">
                    <Thumb kind={artFor(x.title, x.area)} area={x.area} size="lg" />
                    <span>
                      {x.time && <b className="when">{x.time}</b>}
                      <span className="title">{x.title}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
