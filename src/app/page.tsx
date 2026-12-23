"use client";
import { ensureCurrentPlans } from "@/app/gym/sync";
import Link from "next/link";
import { useEffect, useState } from "react";
import Landscape, { type Moment } from "@/components/art/Landscape";
import Scene from "@/components/art/Scene";
import Thumb from "@/components/art/Thumb";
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
  const ready = now !== null && !loading && events !== null;
  const hhmm = now?.toTimeString().slice(0, 5) ?? "";
  // El entreno ya sale como tarea: su cita en el calendario no se repite.
  const gymTask = tasks.some((t) => t.area === "gym");
  const items: Item[] = [
    ...(events ?? [])
      .filter((e) => (e.end ?? e.start ?? "99") >= hhmm && !(e.area === "gym" && gymTask))
      .map((e) => ({ id: e.id, title: e.title, area: e.area, time: e.start ?? "Todo el día", href: "/calendario" })),
    ...tasks
      .filter((t) => !t.done && !t.parent_id)
      .map((t) => ({ id: t.id, title: t.title, area: home(t.area), time: null, href: `/${home(t.area)}` })),
  ];
  // Calendario cuenta todo lo de hoy.
  const pending = (area: string) => items.filter((x) => area === "calendario" || x.area === area).length;
  const countLabel = (n: number) => (n ? `${n} pendiente${n > 1 ? "s" : ""} hoy` : "Al día");
  const raw = now?.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  const date = raw ? raw[0].toUpperCase() + raw.slice(1) : "\u00a0";
  const moment = now ? momentOf(now) : null;

  return (
    <main className="home">
      <div className={`hello ${moment ?? "espera"}`}>
        <Landscape moment={moment} />
        <p>{date}</p>
        <h1>{moment ? `${GREETING[moment]}, Pedro` : "Hola, Pedro"}</h1>
      </div>
      <div className="grid">
        {AREAS.map((a) => (
          <Link key={a.key} href={a.href} className={`tile a-${a.key} ${a.key}`}>
            <Scene name={a.key} day={now?.getDate()} />
            <span className="label">
              {a.label}
              <span className="count">
                {ready ? countLabel(pending(a.key)) : "\u00a0"}
              </span>
            </span>
          </Link>
        ))}
      </div>
      {ready && items.length > 0 && (
        <>
          <h2 className="today-title">Lo que te queda hoy</h2>
          <div className="todo">
            {items.map((x) => (
              <Link key={x.id} href={x.href} className="todo-card">
                <Thumb kind={artFor(x.title, x.area)} area={x.area} size="lg" />
                <span>
                  {x.time && <b className="when">{x.time}</b>}
                  <span className="title">{x.title}</span>
                </span>
              </Link>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
