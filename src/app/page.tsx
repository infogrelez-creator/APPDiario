"use client";
import { ensureCurrentPlans } from "@/app/gym/sync";
import Link from "next/link";
import { useEffect } from "react";
import { useTasks } from "@/lib/useTasks";
import { useNow } from "@/lib/useNow";

const AREAS = [
  { key: "grelez", label: "GRELEZ", icon: "◆", href: "/grelez" },
  { key: "calendario", label: "CALENDARIO", icon: "▦", href: "/calendario" },
  { key: "personal", label: "PERSONAL", icon: "■", href: "/personal" },
  { key: "gym", label: "GYM", icon: "▲", href: "/gym" },
  { key: "frances", label: "FRANCÉS", icon: "●", href: "/frances" },
] as const;

function greeting(now: Date) {
  const h = now.getHours();
  return h < 13 ? "Buenos días" : h < 20 ? "Buenas tardes" : "Buenas noches";
}

export default function Home() {
  const { tasks } = useTasks();
  const now = useNow();
  // Asegura que el plan de gym de esta semana existe y está en el calendario.
  const day = now?.toLocaleDateString("sv-SE");
  useEffect(() => {
    if (day) ensureCurrentPlans(day);
  }, [day]);
  // Calendario cuenta todo lo de hoy; Personal incluye las antiguas tareas sueltas del calendario.
  const pending = (area: string) =>
    tasks.filter((t) => !t.done && !t.parent_id && (area === "calendario" || t.area === area || (area === "personal" && t.area === "calendario"))).length;
  const raw = now?.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  const date = raw ? raw[0].toUpperCase() + raw.slice(1) : "\u00a0";

  return (
    <main>
      <div className="hello">
        <p className="muted" style={{ margin: 0 }}>{date}</p>
        <h1>{now ? `${greeting(now)}, Pedro` : "Hola, Pedro"}</h1>
      </div>
      <div className="grid">
        {AREAS.map((a) => (
          <Link key={a.key} href={a.href} className={`tile ${a.key}`}>
            <span className="icon">{a.icon}</span>
            <span>
              {a.label}
              <div className="count">
                {pending(a.key) ? `${pending(a.key)} pendiente${pending(a.key) > 1 ? "s" : ""} hoy` : "Al día"}
              </div>
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
