"use client";
import { getStore } from "@/lib/store";
import { addMinutes } from "@/lib/store";
import { basePlan, type WeekPlan } from "@/lib/gym";
import { currentProfile } from "@/lib/profile";

/**
 * Lleva el plan al calendario: un evento (sección gym) y una tarea "Entreno" por cada día de entreno.
 * Si cambió la hora o el contenido, rehace el evento. Devuelve el plan con los ids guardados.
 */
export async function syncPlanToCalendar(plan: WeekPlan, previous: WeekPlan | null): Promise<WeekPlan> {
  const s = await getStore();
  const today = new Date().toLocaleDateString("sv-SE");
  const days = [];
  for (const day of plan.days) {
    const old = previous?.days.find((d) => d.date === day.date);
    const trains = day.type !== "descanso";
    const same = old && old.type === day.type && old.title === day.title && old.time === day.time;
    let { event_id = old?.event_id ?? null, task_id = old?.task_id ?? null } = day;

    if (old && !same && day.date >= today) {
      if (old.event_id) await s.deleteEvent(old.event_id).catch(() => {});
      if (old.task_id) await s.deleteTask(old.task_id).catch(() => {});
      event_id = task_id = null;
    }
    if (trains && day.date >= today) {
      if (!event_id && day.time) {
        const ev = await s.addEvent({
          title: `Gym · ${day.title}`,
          date: day.date,
          start: day.time,
          end: addMinutes(day.time, day.minutes || 50),
          area: "gym",
        });
        event_id = ev.id;
      }
      if (!task_id) {
        const t = await s.addTask({ title: `Entreno: ${day.title}`, area: "gym", due_date: day.date });
        task_id = t.id;
      }
    }
    days.push({ ...day, event_id, task_id });
  }
  return { ...plan, days };
}

/** El plan base de Pedro es para su material y su nivel; los demás empiezan con uno sin material. */
export const basePlanFor = (ws: string) => basePlan(ws, currentProfile().business !== "grelez");

const inflight = new Map<string, Promise<WeekPlan>>();

/** Plan de la semana; si no existe, crea el plan base y lo lleva al calendario (una sola vez). */
export function ensurePlan(ws: string): Promise<WeekPlan> {
  if (!inflight.has(ws)) {
    const p = (async () => {
      const s = await getStore();
      const existing = await s.plan(ws);
      if (existing) return applySwaps(existing);
      const plan = await syncPlanToCalendar(basePlanFor(ws), null);
      await s.savePlan(plan);
      return applySwaps(plan);
    })();
    p.finally(() => setTimeout(() => inflight.delete(ws), 2000));
    inflight.set(ws, p);
  }
  return inflight.get(ws)!;
}

/** Semanas que deben tener plan: la actual y, los domingos, la siguiente. */
export async function ensureCurrentPlans(today: string) {
  // Quien ha quitado Gym de su portada no quiere entrenos en su calendario.
  if (!currentProfile().sections.includes("gym")) return [];
  const { weekStart, addDays } = await import("@/lib/gym");
  const ws = weekStart(today);
  const weeks = [ws];
  if (new Date(`${today}T12:00:00`).getDay() === 0) weeks.push(addDays(ws, 7));
  for (const w of weeks) await ensurePlan(w).catch(() => {});
  return weeks;
}

/** Aplica (una sola vez por día) los cambios de entreno pedidos para días concretos. */
async function applySwaps(plan: WeekPlan): Promise<WeekPlan> {
  if (currentProfile().business !== "grelez") return plan;
  const { DAY_SWAPS } = await import("@/lib/gym");
  const today = new Date().toLocaleDateString("sv-SE");
  const todo = plan.days.filter((d) => d.date >= today && DAY_SWAPS[d.date] && d.title !== DAY_SWAPS[d.date].title
    && !localStorage.getItem(`diaadia:swap:${d.date}`));
  if (!todo.length) return plan;
  const next = {
    ...plan,
    days: plan.days.map((d) => (todo.includes(d) ? { ...d, ...DAY_SWAPS[d.date], time: d.time ?? "07:30" } : d)),
  };
  const synced = await syncPlanToCalendar(next, plan);
  await (await getStore()).savePlan(synced);
  todo.forEach((d) => localStorage.setItem(`diaadia:swap:${d.date}`, "1"));
  return synced;
}
