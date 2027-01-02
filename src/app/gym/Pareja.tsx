"use client";
import { useEffect, useState } from "react";
import { Mark } from "@/components/Check";
import WeekNav from "@/components/WeekNav";
import Thumb, { Empty } from "@/components/art/Thumb";
import { addDays, weekStart, type WeekPlan, type Workout } from "@/lib/gym";
import { supabase } from "@/lib/supabase";
import { dayArt, summary } from "./workout";

type Shared = Pick<Workout, "id" | "date" | "type" | "title" | "exercises" | "run" | "climbs">;
type Person = { user_id: string; name: string; plan: WeekPlan | null; workouts: Shared[] };
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString("es-ES", o);

/** Los entrenamientos de la otra persona de la casa, solo para mirarlos. Sus notas y sensaciones no llegan. */
export default function Pareja({ today }: { today: string }) {
  const [ws, setWs] = useState(weekStart(today));
  const [data, setData] = useState<{ ws: string; people: Person[] } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let alive = true;
    supabase.rpc("housemates_gym", { p_from: ws, p_to: addDays(ws, 6) }).then(({ data, error }) => {
      if (!alive) return;
      setFailed(!!error);
      if (!error) setData({ ws, people: data as Person[] });
    });
    return () => { alive = false; };
  }, [ws]);

  const people = data?.ws === ws ? data.people : null;
  return (
    <>
      <WeekNav label={`${fmt(ws, { day: "numeric", month: "short" })} – ${fmt(addDays(ws, 6), { day: "numeric", month: "short" })}`}
        onPrev={() => setWs(addDays(ws, -7))} onNext={ws < weekStart(today) ? () => setWs(addDays(ws, 7)) : undefined} />
      {failed ? <p className="empty error-msg" role="alert">No se han podido cargar los entrenamientos.</p>
        : !people ? <p className="empty">Cargando…</p>
        : people.map((p) => <Semana key={p.user_id} person={p} today={today} />)}
    </>
  );
}

function Semana({ person, today }: { person: Person; today: string }) {
  const planned = person.plan?.days.filter((d) => d.type !== "descanso") ?? [];
  const trained = new Set(person.workouts.map((w) => w.date));
  return (
    <>
      <h2 className="section">Lo que ha hecho {person.name}</h2>
      <div className="list">
        {person.workouts.length === 0 ? <Empty kind="dumbbell" area="gym">Nada registrado esta semana.</Empty> : person.workouts.map((w) => (
          <details key={w.id} className="event mate">
            <summary className="row">
              <Thumb kind={dayArt(w)} area="gym" />
              <span className="grow">
                <span className="title">{w.title ?? "Entreno"}</span>
                <span className="sub">{fmt(w.date, { weekday: "long" })} · {summary(w)}</span>
              </span>
            </summary>
            <div className="subs">
              {w.exercises.map((e, i) => (
                <div key={i} className="small">
                  <b>{e.name}</b> · {e.sets.map((s) => `${s.reps}${s.kg ? ` × ${String(s.kg).replace(".", ",")} kg` : ""}`).join(", ")}
                </div>
              ))}
              {w.climbs.length > 0 && <div className="small">{w.climbs.map((c) => `${c.grade}${c.sent ? "" : " (sin encadenar)"}`).join(", ")}</div>}
            </div>
          </details>
        ))}
      </div>
      {planned.length > 0 && (
        <>
          <h2 className="section">Su plan</h2>
          <div className="list">
            {planned.map((d) => (
              <div key={d.date} className="row">
                <Mark on={trained.has(d.date)} />
                <Thumb kind={dayArt(d)} area="gym" />
                <span className="grow">
                  <span className="title">{d.title}</span>
                  <span className="sub">{fmt(d.date, { weekday: "long" })}{d.time ? ` · ${d.time}` : ""}{trained.has(d.date) ? " · hecho" : d.date < today ? " · sin registrar" : ""}</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
