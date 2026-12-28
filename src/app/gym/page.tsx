"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import DeleteButton from "@/components/DeleteButton";
import Icon from "@/components/Icon";
import Tabs from "@/components/Tabs";
import Top from "@/components/Top";
import WeekNav from "@/components/WeekNav";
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
import Menu from "./Menu";
import { Music, Timer } from "./Timer";

type Tab = "hoy" | "semana" | "progreso" | "menu";

export default function Page() {
  const now = useNow();
  return (
    <main>
      <Top title="Gym" scene="gym" />
      {!now && <p className="empty">Cargando…</p>}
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
      <Tabs label="Apartados de Gym" options={[["hoy", "Hoy"], ["semana", "Semana"], ["menu", "Menú"], ["progreso", "Progreso"]]} value={tab} onChange={setTab} />
      {tab === "hoy" && <Hoy today={today} />}
      {tab === "semana" && <Semana today={today} />}
      {tab === "menu" && <Menu today={today} />}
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
  // Con el temporizador en marcha, su acción es la principal de la pantalla.
  const [timing, setTiming] = useState(false);

  const load = useCallback(async () => setDone(await (await getStore()).workouts(today, today)), [today]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load();
  }, [load]);

  if (plan === undefined) return <p className="empty">Cargando…</p>;

  return (
    <>
      {day && (
        <section className="panel" aria-labelledby="plan-hoy">
          <div className="panel-top">
            <b>{TYPE_LABEL[day.type]}</b>
            {day.time && <span>{day.time} · {day.minutes} min</span>}
          </div>
          <h2 id="plan-hoy">{day.title}</h2>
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
            <div className="rest">
              <Thumb kind={dayArt(day)} area="gym" size="lg" />
              <p>{day.note}</p>
            </div>
          )}
          {day.exercises.length > 0 && day.note && <p className="after">{day.note}</p>}
        </section>
      )}
      {logging ? (
        <Logger
          date={today}
          initial={day?.type === "fuerza" ? fromPlan(day) : []}
          initialType={day && day.type !== "descanso" ? day.type : "fuerza"}
          title={day?.type !== "descanso" ? day?.title ?? null : null}
          secondary={timing}
          onDone={() => { setLogging(false); load(); }}
        />
      ) : (
        <button className={`btn block ${timing || done.length ? "sec" : ""}`} style={{ margin: "12px 0" }} onClick={() => setLogging(true)}>
          {done.length ? "Registrar otro entreno" : day?.type === "descanso" ? "Registrar entreno extra" : "Registrar entreno de hoy"}
        </button>
      )}

      {day && day.type === "fuerza" && !/crossfit/i.test(day.title) && (
        <button className="btn sec block" onClick={() => swapTo(bodyweightFor(day.title))}>
          Sin pesas hoy: cambiar por CrossFit con peso corporal
        </button>
      )}

      {day && day.type !== "descanso" && (
        <div className="gym-tools">
          <Timer day={day} onActive={setTiming} />
          <Music day={day} />
        </div>
      )}

      {done.length > 0 && (
        <>
          <h2 className="section">Hecho hoy</h2>
          <div className="list">{done.map((w) => <WorkoutRow key={w.id} w={w} onDelete={load} />)}</div>
        </>
      )}
    </>
  );
}

const GRADES = ["4", "5a", "5b", "5c", "6a", "6a+", "6b", "6b+", "6c", "6c+", "7a", "7a+"];

function Logger({ date, initial, initialType, title, secondary, onDone }: {
  date: string; initial: ExerciseLog[]; initialType: WorkoutType; title: string | null; secondary: boolean; onDone: () => void;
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

  // En el teclado español los decimales van con coma.
  const dist = Number(km.replace(",", "."));
  const pace = dist > 0 && Number(min) > 0 ? Number(min) / dist : null;

  const save = async () => {
    const s = await getStore();
    await s.saveWorkout({
      date, type,
      title: type === "fuerza" ? title : TYPE_LABEL[type],
      exercises: type === "fuerza" ? exercises.filter((e) => e.sets.some((x) => x.reps > 0)) : [],
      run: type === "carrera" && dist > 0 ? { km: dist, min: Number(min) || 0 } : null,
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
      <div className="chips" role="group" aria-label="Tipo de entreno">
        {(["fuerza", "carrera", "rocodromo"] as WorkoutType[]).map((t) => (
          <button key={t} className="chip" aria-pressed={type === t} onClick={() => setType(t)}>{TYPE_LABEL[t]}</button>
        ))}
      </div>

      {type === "fuerza" && (
        <>
          {exercises.map((e, ei) => (
            <div key={ei} className="ex">
              <div className="ex-head"><Thumb kind={artFor(e.name, "gym")} area="gym" /><b>{e.name}</b><button className="iconbtn" onClick={() => removeEx(ei)} aria-label={`Quitar: ${e.name}`}><Icon name="x" /></button></div>
              <div className="sets">
                <span className="setn">Serie</span><span>Reps</span><span>Kg</span>
                {e.sets.map((s, si) => (
                  <div key={si} style={{ display: "contents" }}>
                    <span className="setn">{si + 1}</span>
                    <input inputMode="numeric" aria-label={`${e.name}, serie ${si + 1}, repeticiones`} value={s.reps || ""} placeholder="máx" onChange={(ev) => setSet(ei, si, "reps", ev.target.value)} />
                    <input inputMode="decimal" aria-label={`${e.name}, serie ${si + 1}, kilos`} value={s.kg ?? ""} placeholder="—" onChange={(ev) => setSet(ei, si, "kg", ev.target.value)} />
                  </div>
                ))}
              </div>
              <button className="link" onClick={() => addSet(ei)}><Icon name="plus" />Añadir serie</button>
            </div>
          ))}
          <form className="add" onSubmit={(ev) => { ev.preventDefault(); if (newEx.trim()) { setExercises((x) => [...x, { name: newEx.trim(), sets: [{ reps: 10, kg: null }] }]); setNewEx(""); } }}>
            <input value={newEx} onChange={(e) => setNewEx(e.target.value)} placeholder="Añadir ejercicio" aria-label="Nuevo ejercicio" enterKeyHint="done" />
            <button className="btn sec square" aria-label="Añadir ejercicio"><Icon name="plus" /></button>
          </form>
        </>
      )}

      {type === "carrera" && (
        <>
          <div className="two">
            <label className="field"><span>Distancia (km)</span><input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} /></label>
            <label className="field"><span>Tiempo (min)</span><input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} /></label>
          </div>
          {pace && <p className="hint">Ritmo: {fmtPace(pace)} /km</p>}
        </>
      )}

      {type === "rocodromo" && (
        <>
          <p className="hint">Toca el grado de cada vía. Toca una vía para marcarla como encadenada.</p>
          <div className="chips" role="group" aria-label="Añadir vía por grado">
            {GRADES.map((g) => <button key={g} className="chip" onClick={() => setClimbs((c) => [...c, { grade: g, sent: true }])}>{g}</button>)}
          </div>
          {climbs.length > 0 && (
            <>
              <h2 className="section">Tus vías</h2>
              <div className="chips">
                {climbs.map((c, i) => (
                  <button key={i} className="chip" aria-pressed={c.sent} aria-label={`${c.grade}, encadenada`} onClick={() => setClimbs((cs) => cs.map((x, j) => (j === i ? { ...x, sent: !x.sent } : x)))}>
                    {c.grade} {c.sent && <Icon name="check" />}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <h2 className="section">¿Qué tal?</h2>
      <div className="chips" role="group" aria-label="¿Qué tal?, de 1 a 5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} className="chip" aria-pressed={feeling === n} onClick={() => setFeeling(n)}>{n}</button>
        ))}
        <span className="hint">1 fatal · 5 genial</span>
      </div>
      <label className="field"><span>Notas</span><textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Molestias, energía, qué subir la próxima vez…" /></label>
      <div className="two">
        <button className="btn sec" onClick={onDone}>Cancelar</button>
        <button className={`btn ${secondary ? "sec" : ""}`} onClick={save}>Guardar entreno</button>
      </div>
    </div>
  );
}

const fmtPace = (p: number) => `${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, "0")}`;

function summary(w: Workout) {
  if (w.type === "carrera" && w.run) return `${String(w.run.km).replace(".", ",")} km · ${w.run.min} min${w.run.min ? ` · ${fmtPace(w.run.min / w.run.km)}/km` : ""}`;
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  if (w.type === "rocodromo") return `${count(w.climbs.length, "vía", "vías")} · ${count(w.climbs.filter((c) => c.sent).length, "encadenada", "encadenadas")}`;
  const sets = w.exercises.reduce((n, e) => n + e.sets.length, 0);
  return `${count(w.exercises.length, "ejercicio", "ejercicios")} · ${count(sets, "serie", "series")}`;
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
        <DeleteButton name={w.title ?? TYPE_LABEL[w.type]} onDelete={async () => { await (await getStore()).deleteWorkout(w.id); onDelete(); }} />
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
      <WeekNav
        label={`${fmt(ws, { day: "numeric", month: "short" })} – ${fmt(addDays(ws, 6), { day: "numeric", month: "short" })}`}
        onPrev={() => { setWs(addDays(ws, -7)); setMsg(null); }}
        onNext={() => { setWs(addDays(ws, 7)); setMsg(null); }}
      />

      {plan && <p className="note"><b>{plan.source === "claude" ? "Tu entrenador:" : "Plan base:"}</b> {plan.summary}</p>}
      {msg && <p className="note" role="status">{msg}</p>}

      <button className={`btn block ${plan ? "sec" : ""}`} style={{ marginBottom: 12 }} onClick={askClaude} disabled={busy}>
        {busy ? "Claude está preparando tu semana…" : plan ? "Rehacer el plan con Claude" : "Preparar esta semana con Claude"}
      </button>

      {plan === null && !isFuture && <div className="list"><p className="empty">No hubo plan esta semana.</p></div>}
      {plan === null && isFuture && (
        <div className="list"><div className="empty">
          Aún no hay plan. Cada domingo Claude te preparará uno.<br />
          <button className="link" onClick={() => save(basePlan(ws))}>Usar el plan base</button>
        </div></div>
      )}

      {plan && (
        <div className="list">
          {plan.days.map((d) => {
            const rest = d.type === "descanso";
            const head = (
              <>
                <span className="time">
                  {fmt(d.date, { weekday: "short" }).replace(".", "")}
                  <span>{fmt(d.date, { day: "numeric" })}</span>
                </span>
                <Thumb kind={dayArt(d)} area="gym" />
                <span className="grow">
                  <span className="title">{d.title}</span>
                  {d.date === today && <span className="sub"><b>Hoy</b></span>}
                  <span className="sub">{rest ? d.note : `${TYPE_LABEL[d.type]}${d.time ? ` · ${d.time}` : ""} · ${d.minutes} min`}</span>
                </span>
                {!rest && <Icon name="down" className="chevron" />}
              </>
            );
            return (
              <div key={d.date} className={`event ${d.date < today ? "past" : ""}`}>
                {rest ? (
                  <div className="row">{head}</div>
                ) : (
                  <button className="row" aria-expanded={open === d.date} onClick={() => setOpen(open === d.date ? null : d.date)}>{head}</button>
                )}
                {open === d.date && !rest && (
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
            );
          })}
        </div>
      )}
      {plan && <p className="hint" style={{ marginTop: 12 }}>Los días de entreno se añaden solos a tu calendario.</p>}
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

  if (!stats) return <p className="empty">Cargando…</p>;
  const maxBar = Math.max(5, ...stats.counts.map((c) => c.count));
  const dec = (n: number) => n.toFixed(1).replace(".", ",");

  return (
    <>
      <div className="stats">
        <div><b>{stats.counts.at(-1)!.count}/4</b><span>esta semana</span></div>
        <div><b>{stats.streak}</b><span>semanas cumpliendo</span></div>
        <div><b>{stats.monthSessions}</b><span>días en 30 días</span></div>
      </div>

      {stats.counts.some((c) => c.count > 0) && (
        <>
          <h2 className="section">Constancia · días por semana</h2>
          <div className="card">
            <div className="bars" role="img" aria-label={`Días entrenados en las últimas ${stats.counts.length} semanas: ${stats.counts.map((c) => c.count).join(", ")}`}>
              {stats.counts.map((c) => (
                <div key={c.week} className="bcol">
                  <div className="btrack">
                    <div className={`bfill ${c.count >= 4 ? "ok" : ""}`} style={{ height: `${(c.count / maxBar) * 100}%` }} />
                  </div>
                  <span>{new Date(`${c.week}T12:00:00`).getDate()}</span>
                </div>
              ))}
              <div className="goalline" style={{ "--f": 4 / maxBar } as React.CSSProperties} />
            </div>
            <p className="hint" style={{ margin: "12px 0 0" }}>La línea marca tu objetivo de 4 días.</p>
          </div>
        </>
      )}

      <h2 className="section">Fuerza · mejor serie</h2>
      <div className="list">
        {stats.lifts.length === 0 ? <Empty kind="dumbbell" area="gym">Registra tu primer entreno de fuerza.</Empty> : stats.lifts.map(([name, l]) => (
          <div key={name} className="row">
            <Thumb kind={artFor(name, "gym")} area="gym" />
            <div className="grow"><div className="title">{name}</div><div className="sub">{l.n} {l.n === 1 ? "sesión" : "sesiones"}</div></div>
            <div className="value">
              {l.best ? `${l.best} kg × ${l.bestReps}` : `${l.bestReps} reps`}
              {l.best > l.first && <span className="sub">+{l.best - l.first} kg</span>}
            </div>
          </div>
        ))}
      </div>

      <h2 className="section">Carrera y rocódromo</h2>
      <div className="stats plain">
        <div><b>{dec(stats.km30)}</b><span>km en 30 días</span></div>
        <div><b>{stats.longest ? dec(stats.longest) : "—"}</b><span>km tirada más larga</span></div>
        <div><b>{stats.bestPace ? fmtPace(stats.bestPace) : "—"}</b><span>mejor ritmo /km</span></div>
        <div><b>{stats.routes}</b><span>vías escaladas</span></div>
        <div><b>{stats.maxGrade ?? "—"}</b><span>grado máximo encadenado</span></div>
      </div>
    </>
  );
}
