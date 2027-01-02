/** Cómo se enseña un entreno: su dibujo y su resumen. */
import { TYPE_LABEL, type PlanDay, type Workout } from "@/lib/gym";
import { artFor } from "@/lib/illustrate";

/** Dibujo de un entreno: carrera y rocódromo por tipo, fuerza según el título. */
export const dayArt = (d: { type: PlanDay["type"]; title: string | null }) =>
  d.type === "fuerza" ? artFor(d.title ?? "", "gym") : artFor(TYPE_LABEL[d.type], "gym");

export const fmtPace = (p: number) => `${Math.floor(p)}:${String(Math.round((p % 1) * 60)).padStart(2, "0")}`;

export function summary(w: Pick<Workout, "type" | "run" | "climbs" | "exercises">) {
  if (w.type === "carrera" && w.run) return `${String(w.run.km).replace(".", ",")} km · ${w.run.min} min${w.run.min ? ` · ${fmtPace(w.run.min / w.run.km)}/km` : ""}`;
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  if (w.type === "rocodromo") return `${count(w.climbs.length, "vía", "vías")} · ${count(w.climbs.filter((c) => c.sent).length, "encadenada", "encadenadas")}`;
  const sets = w.exercises.reduce((n, e) => n + e.sets.length, 0);
  return `${count(w.exercises.length, "ejercicio", "ejercicios")} · ${count(sets, "serie", "series")}`;
}
