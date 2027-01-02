"use client";
/**
 * Sube a la cuenta lo que la app guardaba solo en este móvil. Lo del móvil no se borra, y repetirlo
 * no duplica nada: cada cosa conserva su id.
 */
import type { PlanDay, WeekPlan } from "./gym";
import { supabase } from "./supabase";

const KEYS = { main: "diaadia:v1", menu: "diaadia:menu:v1", skills: "diaadia:skills:v1" };
const DONE = "diaadia:subido";
type Row = Record<string, unknown>;

const parse = (key: string) => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
};
const read = () => {
  const main = (parse(KEYS.main) ?? {}) as Record<string, Row[] | undefined>;
  const menu = (parse(KEYS.menu) ?? {}) as { dishes?: Row[]; shopping?: Row[]; log?: Row[]; goal?: number | null };
  return { main, menu, skills: (parse(KEYS.skills) ?? []) as Row[] };
};

/** Cuántas cosas hay en este móvil sin subir (0 si ya se subieron). */
export function pendingLocal(): number {
  if (localStorage.getItem(DONE)) return 0;
  const { main, menu, skills } = read();
  return [...Object.values(main), menu.dishes, menu.shopping, menu.log, skills]
    .reduce((n, rows) => n + (Array.isArray(rows) ? rows.length : 0), 0);
}

const pick = (row: Row, cols: string) =>
  Object.fromEntries(cols.split(",").filter((c) => row[c] !== undefined).map((c) => [c, row[c]]));

/** Solo añade: si algo ya está en la cuenta, manda lo de la cuenta. */
async function put(table: string, rows: Row[] | undefined, cols: string, onConflict = "id") {
  // PostgREST pide las mismas columnas en todas las filas de un envío.
  const groups = new Map<string, Row[]>();
  for (const r of (rows ?? []).map((x) => pick(x, cols))) {
    const k = Object.keys(r).join();
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  for (const group of groups.values()) {
    for (let i = 0; i < group.length; i += 300) {
      const { error } = await supabase.from(table).upsert(group.slice(i, i + 300), { onConflict, ignoreDuplicates: true });
      if (error) throw new Error(`${table}: ${error.message}`);
    }
  }
}

export async function importLocal(userId: string) {
  const { main, menu, skills } = read();

  // Semanas que la cuenta ya tiene planificadas: su plan manda, y los entrenos que este móvil creó
  // para esas mismas semanas se quedan fuera para no salir dos veces.
  const { data, error } = await supabase.from("gym_plans").select("week_start,plan");
  if (error) throw new Error(error.message);
  const cloud = new Map((data as { week_start: string; plan: WeekPlan }[]).map((p) => [p.week_start, p.plan]));
  const plans = (main.plans ?? []) as unknown as WeekPlan[];
  const ids = (ds: PlanDay[]) => ds.flatMap((d) => [d.event_id, d.task_id]);
  const skip = new Set(plans.filter((p) => cloud.has(p.week_start))
    .flatMap((p) => { const own = new Set(ids(cloud.get(p.week_start)!.days)); return ids(p.days).filter((id) => !own.has(id)); }));
  const keep = (r: Row) => ![r.id, r.event_id, r.parent_id].some((id) => skip.has(id as string));

  const events = (main.events ?? []).filter(keep);
  const tasks = (main.tasks ?? []).filter(keep);
  const taskIds = new Set(tasks.map((t) => t.id));
  const TASK = "id,title,area,due_date,done,priority,priority_reason,parent_id,event_id,created_at";

  await put("events", events, "id,title,date,start,end,area");
  await put("tasks", tasks.filter((t) => !t.parent_id || !taskIds.has(t.parent_id)).map((t) => ({ ...t, parent_id: null })), TASK);
  await put("tasks", tasks.filter((t) => t.parent_id && taskIds.has(t.parent_id)), TASK);
  await Promise.all([
    put("ideas", main.ideas, "id,text,created_at"),
    put("faults", main.faults, "id,text,why,fixed,created_at"),
    put("clients", main.clients?.map((c) => ({ ...c, met_when: c.met_when || null })), "id,name,company,activity,phone,email,met_where,met_when,notes,updated_at"),
    put("skills", skills, "id,name,use_when,instructions,idea,created_at,updated_at"),
    put("goals", main.goals, "id,week_start,title,target,progress,created_at"),
    put("notes", main.notes, "id,text,date,created_at,updated_at"),
    put("movements", main.movements, "id,date,kind,cents,category,note,created_at"),
    put("gym_workouts", main.workouts, "id,date,type,title,exercises,run,climbs,feeling,notes,created_at"),
    put("fr_sessions", main.fr, "date,content,done,answers,minutes", "user_id,date"),
    put("fr_writings", main.writings, "id,date,task,text,correction,created_at"),
    put("fr_vocab", main.vocab, "word,translation,example,known,added", "user_id,word"),
    put("food_dishes", menu.dishes, "date,meal,title,ingredients,kcal", "user_id,date,meal"),
    put("food_shopping", menu.shopping, "id,name,done,created_at"),
    put("food_log", menu.log, "id,date,meal,name,grams,kcal,protein,source,created_at"),
    put("food_goal", menu.goal ? [{ kcal: menu.goal }] : [], "kcal", "user_id"),
  ]);
  // Los planes, al final: si algo falla antes, al repetir no parecerán ya subidos.
  await put("gym_plans", plans.map((plan) => ({ week_start: plan.week_start, plan })), "week_start,plan", "user_id,week_start");
  localStorage.setItem(DONE, userId);
}
