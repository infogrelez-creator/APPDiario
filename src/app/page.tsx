"use client";
import { ensureCurrentPlans } from "@/app/gym/sync";
import Link from "next/link";
import { useEffect } from "react";
import Landscape, { type Moment } from "@/components/art/Landscape";
import Scene from "@/components/art/Scene";
import Thumb from "@/components/art/Thumb";
import { artFor } from "@/lib/illustrate";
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

export default function Home() {
  const { tasks } = useTasks();
  const now = useNow();
  // Asegura que el plan de gym de esta semana existe y está en el calendario.
  const day = now?.toLocaleDateString("sv-SE");
  useEffect(() => {
    if (day) ensureCurrentPlans(day);
  }, [day]);
  const todo = tasks.filter((t) => !t.done && !t.parent_id);
  // Las antiguas tareas sueltas del calendario cuentan como personales.
  const home = (area: string) => (area === "calendario" ? "personal" : area);
  // Calendario cuenta todo lo de hoy.
  const pending = (area: string) => todo.filter((t) => area === "calendario" || home(t.area) === area).length;
  const raw = now?.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  const date = raw ? raw[0].toUpperCase() + raw.slice(1) : "\u00a0";
  const moment = now ? momentOf(now) : "dia";

  return (
    <main className="home">
      <div className={`hello ${moment}`}>
        <Landscape moment={moment} />
        <p>{date}</p>
        <h1>{now ? `${GREETING[moment]}, Pedro` : "Hola, Pedro"}</h1>
      </div>
      <div className="grid">
        {AREAS.map((a) => (
          <Link key={a.key} href={a.href} className={`tile a-${a.key} ${a.key}`}>
            <Scene name={a.key} day={now?.getDate()} />
            <span className="label">
              {a.label}
              <span className="count">
                {pending(a.key) ? `${pending(a.key)} pendiente${pending(a.key) > 1 ? "s" : ""} hoy` : "Al día"}
              </span>
            </span>
          </Link>
        ))}
      </div>
      {todo.length > 0 && (
        <>
          <h2 className="today-title">Lo que te queda hoy</h2>
          <div className="todo">
            {todo.map((t) => (
              <Link key={t.id} href={`/${home(t.area)}`} className="todo-card">
                <Thumb kind={artFor(t.title, t.area)} area={home(t.area)} size="lg" />
                <span className="title">{t.title}</span>
              </Link>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
