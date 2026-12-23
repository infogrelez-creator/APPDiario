"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Top from "@/components/Top";
import Thumb, { Empty } from "@/components/art/Thumb";
import { artFor } from "@/lib/illustrate";
import { useNow } from "@/lib/useNow";
import { cloudEnabled, getStore } from "@/lib/store";
import { api } from "@/lib/supabase";
import {
  CROSSFIT_BW, TYPE_LABEL, bodyweightFor, addDays, basePlan, streakWeeks, weekDays, weekStart, weeklyCounts,
  type Climb, type ExerciseLog, type PlanDay, type WeekPlan, type Workout, type WorkoutType,
} from "@/lib/gym";
import { ensurePlan, syncPlanToCalendar } from "./sync";
import { Music, Timer } from "./Timer";

type Tab = "hoy" | "semana" | "progreso";

export default function Page() {
  const now = useNow();
  return (
    <main>
      <Top title="Gym" scene="gym" />
      {now && (
        <Suspense>
          <Gym today={now.toLocaleDateString("sv-SE")} />
        </Suspense>
      )}
    </main>
  );
}

/** Plan de una semana; si no existe, crea el plan base y lo lleva al calendario. */
function usePlan(ws: string, autoCreate: boolean) {
  const [plan, setPlan] = useState<WeekPlan | null | undefined>(undefined);
  const load = useCallback(async () => {
    setPlan(autoCreate ? await ensurePlan(ws) : await (await getStore()).plan(ws));
  }, [ws, autoCreate]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load();
  }, [load]);
  const save = async (next: WeekPlan) => {
    const synced = await syncPlanToCalendar(next, plan ?? null);
    await (await getStore()).savePlan(synced);
    setPlan(synced);
  };
  return { plan, save, reload: load };
}

function Gym({ today }: { today: string }) {
  const [tab, setTab] = useState<Tab>((useSearchParams().get("tab") as Tab) || "hoy");
  return (
    <>
      <div className="tabs">
        {(["hoy", "semana", "progreso"] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? "on gymtab" : ""} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      {tab === "hoy" && <Hoy today={today} />}
      {tab === "semana" && <Semana today={today} />}
      {tab === "progreso" && <Progreso today={today} />}
    </>
  );
}

/* ───────────────────────── HOY ───────────────────────── */

/** Dibujo de un entreno: carrera y rocódromo por tipo, fuerza según el título. */
const dayArt = (d: { type: PlanDay["type"]; title: string | null }) =>
  d.type === "fuerza" ? artFor(d.title ?? "", "gym") : artFor(TYPE_LABEL[d.type], "gym");

const firstNum = (s: string) => Number(s.match(/^\d+/)?.[0] ?? 0) || 0;

function fromPlan(day: PlanDay | undefined): ExerciseLog[] {
  return (day?.exercises ?? []).map((e) => ({
    name: e.name,
    sets: Array.from({ length: e.sets }, () => ({ reps: firstNum(e.reps), kg: e.kg ?? null })),
  }));
}

function Hoy({ today }: { today: string }) {
  const { plan, save } = usePlan(weekStart(today), true);
  const day = plan?.days.find((d) => d.date === today);
  const swapTo = async (alt: typeof CROSSFIT_BW) => {
    if (!plan) return;
    await save({ ...plan, days: plan.days.map((d) => (d.date === today ? { ...d, ...alt, time: d.time ?? "07:30" } : d)) });
  };
  const [done, setDone] = useState<Workout[]>([]);
  const [logging, setLogging] = useState(false);

  const load = useCallback(async () => setDone(await (await getStore()).workouts(today, today)), [today]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load();
  }, [load]);

  if (plan === undefined) return <div className="empty">Cargando…</div>;

  return (
    <>
      {day && (
        <div className={`plancard ${day.type}`}>
          <div className="pc-top">
            <span className="pill">{TYPE_LABEL[day.type]}</span>
            {day.time && <span>{day.time} · {day.minutes} min</span>}
          </div>
          <h2>{day.title}</h2>
          {day.exercises.length > 0 ? (
            <ol>
              {day.exercises.map((e) => (
                <li key={e.name}>
                  <Thumb kind={artFor(e.name, "gym")} area="gym" />
                  <div><b>{e.name}</b> <span>{e.sets}×{e.reps}{e.kg ? ` · ${e.kg} kg` : ""}</span></div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="pc-rest">
              <Thumb kind={dayArt(day)} area="gym" size="lg" />
              <p>{day.note}</p>
            </div>
          )}
          {day.exercises.length > 0 && day.note && <p className="pc-note">{day.note}</p>}
        </div>
      )}
      {day && day.type === "fuerza" && !/crossfit/i.test(day.title) && (
        <button className="link swap" onClick={() => swapTo(bodyweightFor(day.title))}>
          ⇄ Sin pesas hoy: cambiar por CrossFit con peso corporal
        </button>
      )}

      {day && day.type !== "descanso" && (
        <>
          <Timer day={day} />
          <Music day={day} />
        </>
      )}

      {done.length > 0 && (
        <>
          <div className="section">Hecho hoy</div>
          <div className="list">{done.map((w) => <WorkoutRow key={w.id} w={w} onDelete={load} />)}</div>
        </>
      )}

      {logging ? (
        <Logger
          date={today}
          initial={day?.type === "fuerza" ? fromPlan(day) : []}
          initialType={day && day.type !== "descanso" ? day.type : "fuerza"}
          title={day?.type !== "descanso" ? day?.title ?? null : null}
          onDone={() => { setLogging(false); load(); }}
        />
      ) : (
        <button className="btn gymbtn big" onClick={() => setLogging(true)}>
          {done.length ? "+ Registrar otro entreno" : day?.type === "descanso" ? "Registrar entreno extra" : "Registrar entreno de hoy"}
        </button>
      )}
    </>
  );
}

const GRADES = ["4", "5a", "5b", "5c", "6a", "6a+", "6b", "6b+", "6c", "6c+", "7a", "7a+"];

function Logger({ date, initial, initialType, title, onDone }: {
  date: string; initial: ExerciseLog[]; initialType: WorkoutType; title: string | null; onDone: () => void;
}) {
  const [type, setType] = useState<WorkoutType>(initialType);
  const [exercises, setExercises] = useState<ExerciseLog[]>(initial);
  const [newEx, setNewEx] = useState("");
  const [km, setKm] = useState("");
  const [min, setMin] = useState("");
  const [climbs, setClimbs] = useState<Climb[]>([]);
  const [feeling, setFeeling] = useState<number | null>(null);
  const [notes, setNotes] = useState("");

  const setSet = (ei: number, si: number, k: "reps" | "kg", v: string) =>
    setExercises((xs) => xs.map((e, i) => i !== ei ? e : {
      ...e, sets: e.sets.map((s, j) => (j !== si ? s : { ...s, [k]: v === "" ? (k === "kg" ? null : 0) : Number(v.replace(",", ".")) })),
    }));
  const addSet = (ei: number) =>
    setExercises((xs) => xs.map((e, i) => (i !== ei ? e : { ...e, sets: [...e.sets, { ...(e.sets.at(-1) ?? { reps: 8, kg: null }) }] })));
  const removeEx = (ei: number) => setExercises((xs) => xs.filter((_, i) => i !== ei));

  const pace = Number(km) > 0 && Number(min) > 0 ? Number(min) / Number(km.replace(",", ".")) : null;

  const save = async () => {
    const s = await getStore();
    await s.saveWorkout({
      date, type,
      title: type === "fuerza" ? title : TYPE_LABEL[type],
      exercises: type === "fuerza" ? exercises.filter((e) => e.sets.some((x) => x.reps > 0)) : [],
      run: type === "carrera" && Number(km) > 0 ? { km: Number(km.replace(",", ".")), min: Number(min) || 0 } : null,
      climbs: type === "rocodromo" ? climbs : [],
      feeling, notes: notes.trim() || null,
    });
    // Tacha el entreno del día en el resto de la app (inicio y calendario).
    const tasks = await s.tasksFor(date);
    await Promise.all(tasks.filter((t) => t.area === "gym" && !t.done && t.due_date === date).map((t) => s.updateTask(t.id, { done: true })));
    onDone();
  };

  return (
    <div className="logger">
      <div className="chips">
        {(["fuerza", "carrera", "rocodromo"] as WorkoutType[]).map((t) => (
          <button key={t} className={`chip ${type === t ? "on" : ""}`} onClick={() => setType(t)}>{TYPE_LABEL[t]}</button>
        ))}
      </div>

      {type === "fuerza" && (
        <>
          {exercises.map((e, ei) => (
            <div key={ei} className="ex">
              <div className="ex-head"><Thumb kind={artFor(e.name, "gym")} area="gym" /><b className="grow">{e.name}</b><button className="del" onClick={() => removeEx(ei)} aria-label="Quitar">×</button></div>
              <div className="sets">
                <span className="muted small">Serie</span><span className="muted small">Reps</span><span className="muted small">Kg</span>
                {e.sets.map((s, si) => (
                  <div key={si} style={{ display: "contents" }}>
                    <span className="setn">{si + 1}</span>
                    <input inputMode="numeric" value={s.reps || ""} placeholder="máx" onChange={(ev) => setSet(ei, si, "reps", ev.target.value)} />
                    <input inputMode="decimal" value={s.kg ?? ""} placeholder="—" onChange={(ev) => setSet(ei, si, "kg", ev.target.value)} />
                  </div>
                ))}
              </div>
              <button className="link" onClick={() => addSet(ei)}>+ serie</button>
            </div>
          ))}
          <form className="add" onSubmit={(ev) => { ev.preventDefault(); if (newEx.trim()) { setExercises((x) => [...x, { name: newEx.trim(), sets: [{ reps: 10, kg: null }] }]); setNewEx(""); } }}>
            <input value={newEx} onChange={(e) => setNewEx(e.target.value)} placeholder="Añadir ejercicio" enterKeyHint="done" />
            <button className="btn gymbtn">+</button>
          </form>
        </>
      )}

      {type === "carrera" && (
        <div className="two">
          <label className="field"><span>Distancia (km)</span><input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} /></label>
          <label className="field"><span>Tiempo (min)</span><input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} /></label>
          {pace && <p className="muted" style={{ gridColumn: "1/-1", margin: "-4px 4px 8px" }}>Ritmo: {fmtPace(pace)} /km</p>}
        </div>
      )}

      {type === "rocodromo" && (
        <>
          <p className="muted small" style={{ margin: "0 4px 8px" }}>Toca el grado de cada vía. Toca una vía para marcarla como encadenada.</p>
          <div className="chips wrap">
            {GRADES.map((g) => <button key={g} className="chip" onClick={() => setClimbs((c) => [...c, { grade: g, sent: true }])}>{g}</button>)}
          </div>
          <div className="chips wrap">
            {climbs.map((c, i) => (
              <button key={i} className={`chip climb ${c.sent ? "on" : ""}`} onClick={() => setClimbs((cs) => cs.map((x, j) => (j === i ? { ...x, sent: !x.sent } : x)))}>
                {c.grade} {c.sent ? "✓" : "·"}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="section" style={{ marginTop: 14 }}>¿Qué tal?</div>
      <div className="chips">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} className={`chip feel ${feeling === n ? "on" : ""}`} onClick={() => setFeeling(n)}>{n}</button>
        ))}
        <span className="muted small" style={{ alignSelf: "center" }}>1 fatal · 5 genial</span>
      </div>
      <label className="field"><textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notas (molestias, energía, qué subir la próxima vez…)" /></label>
      <div className="two">
        <button className="btn ghost gymghost" onClick={onDone}>Cancelar</button>
        <button className="btn gymbtn" onClick={save}>Guardar entreno</button>
      </div>
    </div>
  );
}

const fmtPace = (p: number) => `${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, "0")}`;

function summary(w: Workout) {
  if (w.type === "carrera" && w.run) return `${w.run.km} km · ${w.run.min} min${w.run.min ? ` · ${fmtPace(w.run.min / w.run.km)}/km` : ""}`;
  if (w.type === "rocodromo") return `${w.climbs.length} vías · ${w.climbs.filter((c) => c.sent).length} encadenadas`;
  const sets = w.exercises.reduce((n, e) => n + e.sets.length, 0);
  return `${w.exercises.length} ejercicios · ${sets} series`;
}

function WorkoutRow({ w, onDelete }: { w: Workout; onDelete?: () => void }) {
  return (
    <div className="row">
      <Thumb kind={dayArt(w)} area="gym" />
      <div className="grow">
        <div className="title">{w.title ?? TYPE_LABEL[w.type]}</div>
        <div className="sub">{summary(w)}{w.feeling ? ` · ${w.feeling}/5` : ""}</div>
      </div>
      {onDelete && (
        <button className="del" aria-label="Borrar" onClick={async () => { await (await getStore()).deleteWorkout(w.id); onDelete(); }}>×</button>
      )}
    </div>
  );
}

/* ───────────────────────── SEMANA ───────────────────────── */

function Semana({ today }: { today: string }) {
  const [ws, setWs] = useState(
    new Date(`${today}T12:00:00`).getDay() === 0 ? addDays(weekStart(today), 7) : weekStart(today),
  );
  const isFuture = ws > weekStart(today);
  const isSunday = new Date(`${today}T12:00:00`).getDay() === 0;
  const { plan, save } = usePlan(ws, ws === weekStart(today) || (isSunday && ws === addDays(weekStart(today), 7)));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(today);

  const askClaude = async () => {
    if (!cloudEnabled) {
      setMsg("El plan de Claude se activa cuando conectemos la app. De momento te dejo el plan base de 4 días.");
      if (!plan) await save(basePlan(ws));
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const s = await getStore();
      const evs = (await Promise.all(weekDays(ws).map((d) => s.events(d)))).flat().filter((e) => e.area !== "gym");
      const r = await api<{ plan: WeekPlan }>("/api/gym/plan", {
        week_start: ws,
        busy: evs.map((e) => ({ date: e.date, start: e.start, end: e.end, title: e.title })),
      });
      await save(r.plan);
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
  };

  const setTime = (date: string, time: string) =>
    plan && save({ ...plan, days: plan.days.map((d) => (d.date === date ? { ...d, time: time || null } : d)) });

  const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString("es-ES", o);

  return (
    <>
      <div className="weeknav">
        <button onClick={() => setWs(addDays(ws, -7))} aria-label="Semana anterior">‹</button>
        <b>{fmt(ws, { day: "numeric", month: "short" })} – {fmt(addDays(ws, 6), { day: "numeric", month: "short" })}</b>
        <button onClick={() => setWs(addDays(ws, 7))} aria-label="Semana siguiente">›</button>
      </div>

      {plan && <div className="ai gymai"><b>{plan.source === "claude" ? "Tu entrenador:" : "Plan base:"}</b> {plan.summary}</div>}
      {msg && <div className="ai gymai">{msg}</div>}

      <button className="btn ghost gymghost" style={{ width: "100%", marginBottom: 14 }} onClick={askClaude} disabled={busy}>
        {busy ? "Claude está preparando tu semana…" : plan ? "✦ Rehacer el plan con Claude" : "✦ Preparar esta semana con Claude"}
      </button>

      {plan === null && !isFuture && <div className="list"><div className="empty">No hubo plan esta semana.</div></div>}
      {plan === null && isFuture && (
        <div className="list"><div className="empty">
          Aún no hay plan. Cada domingo Claude te preparará uno.<br />
          <button className="link" onClick={() => save(basePlan(ws))}>Usar el plan base</button>
        </div></div>
      )}

      {plan && (
        <div className="list">
          {plan.days.map((d) => (
            <div key={d.date} className={`event ${d.date < today ? "past" : ""} ${d.date === today ? "live" : ""}`}>
              <button className="row ev-head" onClick={() => setOpen(open === d.date ? null : d.date)}>
                <div className="time">
                  {fmt(d.date, { weekday: "short" }).replace(".", "")}
                  <span>{fmt(d.date, { day: "numeric" })}</span>
                </div>
                <div className={`bar ${d.type === "descanso" ? "rest" : "gym"}`} />
                <Thumb kind={dayArt(d)} area="gym" />
                <div className="grow">
                  <div className="title">{d.title}</div>
                  <div className="sub">{d.type === "descanso" ? d.note : `${TYPE_LABEL[d.type]}${d.time ? ` · ${d.time}` : ""} · ${d.minutes} min`}</div>
                </div>
                {d.type !== "descanso" && <span className="muted">{open === d.date ? "▾" : "▸"}</span>}
              </button>
              {open === d.date && d.type !== "descanso" && (
                <div className="subs">
                  {d.exercises.map((e) => (
                    <div key={e.name} className="plan-ex">
                      <Thumb kind={artFor(e.name, "gym")} area="gym" size="sm" />
                      <div>
                        <b>{e.name}</b> · {e.sets}×{e.reps}{e.kg ? ` · ${e.kg} kg` : ""}
                        {e.tip && <div className="muted small">{e.tip}</div>}
                      </div>
                    </div>
                  ))}
                  {d.note && <div className="muted small">{d.note}</div>}
                  {d.date >= today && (
                    <label className="timeedit">Hora en el calendario
                      <input type="time" defaultValue={d.time ?? ""} onBlur={(e) => e.target.value !== (d.time ?? "") && setTime(d.date, e.target.value)} />
                    </label>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {plan && <p className="muted small" style={{ margin: "10px 4px" }}>Los días de entreno se añaden solos a tu calendario.</p>}
    </>
  );
}

/* ───────────────────────── PROGRESO ───────────────────────── */

function Progreso({ today }: { today: string }) {
  const [ws, setWs] = useState<Workout[] | null>(null);
  useEffect(() => {
    getStore().then((s) => s.workouts(addDays(today, -365), today)).then(setWs);
  }, [today]);

  const stats = useMemo(() => {
    if (!ws) return null;
    const counts = weeklyCounts(ws, today);
    const lifts = new Map<string, { best: number; bestReps: number; first: number; last: string; n: number }>();
    for (const w of [...ws].reverse()) {
      for (const e of w.exercises) {
        const top = e.sets.reduce((m, s) => ((s.kg ?? 0) > (m.kg ?? 0) || ((s.kg ?? 0) === (m.kg ?? 0) && s.reps > m.reps) ? s : m), { reps: 0, kg: 0 as number | null });
        const kg = top.kg ?? 0;
        const cur = lifts.get(e.name);
        if (!cur) lifts.set(e.name, { best: kg, bestReps: top.reps, first: kg, last: w.date, n: 1 });
        else {
          if (kg > cur.best || (kg === cur.best && top.reps > cur.bestReps)) { cur.best = kg; cur.bestReps = top.reps; }
          cur.last = w.date; cur.n++;
        }
      }
    }
    const runs = ws.filter((w) => w.run).map((w) => w.run!);
    const month = ws.filter((w) => w.date >= addDays(today, -30));
    const sent = ws.flatMap((w) => w.climbs.filter((c) => c.sent).map((c) => c.grade));
    const maxGrade = sent.sort((a, b) => GRADES.indexOf(b) - GRADES.indexOf(a))[0];
    return {
      counts, streak: streakWeeks(counts),
      monthSessions: new Set(month.map((w) => w.date)).size,
      lifts: [...lifts.entries()].sort((a, b) => b[1].n - a[1].n),
      km30: month.reduce((n, w) => n + (w.run?.km ?? 0), 0),
      longest: Math.max(0, ...runs.map((r) => r.km)),
      bestPace: runs.filter((r) => r.min && r.km).map((r) => r.min / r.km).sort((a, b) => a - b)[0],
      routes: ws.reduce((n, w) => n + w.climbs.length, 0),
      maxGrade,
    };
  }, [ws, today]);

  if (!stats) return <div className="empty">Cargando…</div>;
  const maxBar = Math.max(4, ...stats.counts.map((c) => c.count));

  return (
    <>
      <div className="kpis">
        <div><b>{stats.counts.at(-1)!.count}/4</b><span>esta semana</span></div>
        <div><b>{stats.streak}</b><span>semanas cumpliendo</span></div>
        <div><b>{stats.monthSessions}</b><span>días en 30 días</span></div>
      </div>

      <div className="section">Constancia · días por semana</div>
      <div className="card">
        <div className="bars">
          {stats.counts.map((c) => (
            <div key={c.week} className="bcol">
              <div className="btrack">
                <div className="goalline" style={{ bottom: `${(4 / maxBar) * 100}%` }} />
                <div className={`bfill ${c.count >= 4 ? "ok" : ""}`} style={{ height: `${(c.count / maxBar) * 100}%` }} />
              </div>
              <span>{new Date(`${c.week}T12:00:00`).getDate()}</span>
            </div>
          ))}
        </div>
        <p className="muted small" style={{ margin: "8px 0 0" }}>La línea marca tu objetivo de 4 días.</p>
      </div>

      <div className="section">Fuerza · mejor serie</div>
      <div className="list">
        {stats.lifts.length === 0 ? <Empty kind="dumbbell" area="gym">Registra tu primer entreno de fuerza.</Empty> : stats.lifts.map(([name, l]) => (
          <div key={name} className="row">
            <Thumb kind={artFor(name, "gym")} area="gym" />
            <div className="grow"><div className="title">{name}</div><div className="sub">{l.n} sesiones</div></div>
            <b>{l.best ? `${l.best} kg × ${l.bestReps}` : `${l.bestReps} reps`}</b>
            {l.best > l.first && <span className="rank up">+{l.best - l.first} kg</span>}
          </div>
        ))}
      </div>

      <div className="section">Carrera y rocódromo</div>
      <div className="kpis">
        <div><b>{stats.km30.toFixed(1).replace(".", ",")}</b><span>km en 30 días</span></div>
        <div><b>{stats.longest ? stats.longest.toFixed(1).replace(".", ",") : "—"}</b><span>km tirada más larga</span></div>
        <div><b>{stats.bestPace ? fmtPace(stats.bestPace) : "—"}</b><span>mejor ritmo /km</span></div>
        <div><b>{stats.routes}</b><span>vías escaladas</span></div>
        <div><b>{stats.maxGrade ?? "—"}</b><span>grado máximo encadenado</span></div>
      </div>
    </>
  );
}
