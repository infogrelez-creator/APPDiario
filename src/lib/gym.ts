/** Tipos y plan base del Gym (compartido por cliente y servidor). */

export type WorkoutType = "fuerza" | "carrera" | "rocodromo";
export type SetLog = { reps: number; kg: number | null };
export type ExerciseLog = { name: string; sets: SetLog[] };
export type Climb = { grade: string; sent: boolean };

export type Workout = {
  id: string;
  date: string;
  type: WorkoutType;
  title: string | null;
  exercises: ExerciseLog[];
  run: { km: number; min: number } | null;
  climbs: Climb[];
  feeling: number | null; // 1-5
  notes: string | null;
  created_at: string;
};

export type PlannedExercise = { name: string; sets: number; reps: string; kg?: number | null; tip?: string };
export type PlanDay = {
  date: string;
  type: WorkoutType | "descanso";
  title: string;
  time: string | null; // HH:MM
  minutes: number;
  exercises: PlannedExercise[];
  note?: string;
  event_id?: string | null;
  task_id?: string | null;
};
export type WeekPlan = { week_start: string; summary: string; days: PlanDay[]; source: "base" | "claude" };

export const PROFILE =
  "Pedro, 27 años, 76 kg. Deportista de siempre pero ahora poco en forma; trabaja mucho en su empresa (Grelez). " +
  "Objetivo: volver a estar en forma con fuerza 4 días por semana, sin volverse sedentario. Entrena en casa con: " +
  "barra de dominadas, paralelas para fondos, mancuernas y barra con 60 kg en total. También corre y va al rocódromo de vez en cuando.";

export const TYPE_LABEL: Record<WorkoutType | "descanso", string> = {
  fuerza: "Fuerza",
  carrera: "Carrera",
  rocodromo: "Rocódromo",
  descanso: "Descanso",
};

const A: PlannedExercise[] = [
  { name: "Dominadas", sets: 4, reps: "máx (deja 1-2 en reserva)" },
  { name: "Press militar con barra", sets: 3, reps: "8", kg: 30 },
  { name: "Fondos", sets: 3, reps: "8-10" },
  { name: "Remo con barra", sets: 3, reps: "10", kg: 40 },
  { name: "Curl con mancuernas", sets: 3, reps: "12" },
];
const B: PlannedExercise[] = [
  { name: "Sentadilla con barra", sets: 4, reps: "8", kg: 50 },
  { name: "Peso muerto rumano", sets: 3, reps: "10", kg: 50 },
  { name: "Zancadas con mancuernas", sets: 3, reps: "10 por pierna" },
  { name: "Plancha", sets: 3, reps: "45 s" },
];
const C: PlannedExercise[] = [
  { name: "Dominadas supinas", sets: 4, reps: "máx" },
  { name: "Press de suelo con mancuernas", sets: 3, reps: "10" },
  { name: "Remo a una mano", sets: 3, reps: "10 por lado" },
  { name: "Fondos lastrados o lentos", sets: 3, reps: "8" },
  { name: "Elevaciones laterales", sets: 3, reps: "15" },
];
const D: PlannedExercise[] = [
  { name: "Peso muerto", sets: 4, reps: "6", kg: 60 },
  { name: "Sentadilla búlgara", sets: 3, reps: "8 por pierna" },
  { name: "Hip thrust con barra", sets: 3, reps: "12", kg: 60 },
  { name: "Elevaciones de piernas colgado", sets: 3, reps: "10" },
];

// Para empezar sin saber el nivel ni el material de quien entrena.
const START_A: PlannedExercise[] = [
  { name: "Sentadilla", sets: 3, reps: "12" },
  { name: "Flexiones", sets: 3, reps: "8", tip: "Con las manos en una mesa si en el suelo cuestan" },
  { name: "Puente de glúteo", sets: 3, reps: "15" },
  { name: "Plancha", sets: 3, reps: "30 s" },
];
const START_B: PlannedExercise[] = [
  { name: "Zancadas alternas", sets: 3, reps: "10 por pierna" },
  { name: "Remo con una mochila", sets: 3, reps: "12", tip: "Espalda recta, tira con el codo pegado al cuerpo" },
  { name: "Puente de glúteo a una pierna", sets: 3, reps: "8 por pierna" },
  { name: "Plancha lateral", sets: 3, reps: "20 s por lado" },
];

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("sv-SE");
};

/** Lunes de la semana de una fecha. */
export function weekStart(iso: string) {
  const d = new Date(`${iso}T12:00:00`);
  return addDays(iso, -((d.getDay() + 6) % 7));
}
export const weekDays = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i));

/** Plan inicial (sin Claude): torso/pierna 4 días, lun-mar-jue-sáb. */
export function basePlan(start: string, starter = false): WeekPlan {
  const rest = (date: string, note = "Descanso activo: paseo de 30 min o movilidad 10 min"): PlanDay => ({
    date, type: "descanso", title: "Descanso", time: null, minutes: 0, exercises: [], note,
  });
  const s = (date: string, title: string, exercises: PlannedExercise[], time = "07:30"): PlanDay => ({
    date, type: "fuerza", title, time, minutes: 50, exercises, note: "Calienta 5-8 min y deja siempre 1-2 repeticiones en reserva.",
  });
  const d = weekDays(start);
  if (starter) {
    return {
      week_start: start,
      source: "base",
      summary: "Semana para empezar sin material: 3 días de cuerpo entero con el peso corporal. Cuenta tu nivel y lo que tienes en casa en Tu cuenta y el plan se adaptará a ti.",
      days: [
        { ...s(d[0], "Cuerpo entero A", START_A, "18:30"), minutes: 35 }, rest(d[1]),
        { ...s(d[2], "Cuerpo entero B", START_B, "18:30"), minutes: 35 }, rest(d[3]),
        { ...s(d[4], "Cuerpo entero A", START_A, "18:30"), minutes: 35 }, rest(d[5]),
        rest(d[6], "Domingo: revisa la semana y prepara la siguiente"),
      ],
    };
  }
  return {
    week_start: start,
    source: "base",
    summary:
      "Semana de reenganche: torso y pierna alternos, 4 días de fuerza de unos 50 min. Si una serie sale fácil, sube 2,5 kg o 1-2 repeticiones la próxima vez.",
    days: [
      s(d[0], "Torso A", A),
      s(d[1], "Pierna A", B),
      rest(d[2]),
      s(d[3], "Torso B", C),
      rest(d[4], "Opcional: 20-30 min de carrera suave o rocódromo"),
      s(d[5], "Pierna B", D, "10:00"),
      rest(d[6], "Domingo: revisa la semana y prepara la siguiente"),
    ],
  };
}

/** Días seguidos (hasta hoy) con al menos un entreno o un día de descanso planificado. */
export function weeklyCounts(workouts: Workout[], today: string, weeks = 8) {
  const start = weekStart(today);
  return Array.from({ length: weeks }, (_, i) => {
    const ws = addDays(start, -7 * (weeks - 1 - i));
    const we = addDays(ws, 6);
    return { week: ws, count: new Set(workouts.filter((w) => w.date >= ws && w.date <= we).map((w) => w.date)).size };
  });
}

/** Semanas seguidas cumpliendo el objetivo (>= 4 días), contando la actual si ya lo cumple. */
export function streakWeeks(counts: { count: number }[], goal = 4) {
  let n = 0;
  for (let i = counts.length - 1; i >= 0; i--) {
    if (counts[i].count >= goal) n++;
    else if (i !== counts.length - 1) break;
  }
  return n;
}

export { addDays };

/** Alternativa sin material: CrossFit de fuerza con barra de dominadas y peso corporal (~45 min). */
export const CROSSFIT_BW: Pick<PlanDay, "type" | "title" | "minutes" | "exercises" | "note"> = {
  type: "fuerza",
  title: "CrossFit · peso corporal",
  minutes: 45,
  exercises: [
    { name: "EMOM 10' · Dominadas estrictas (min impares)", sets: 5, reps: "3-5", tip: "Deja 1-2 en reserva" },
    { name: "EMOM 10' · Flexiones lentas (min pares)", sets: 5, reps: "6-8", tip: "Baja en 3 s" },
    { name: "Sentadilla búlgara", sets: 4, reps: "8 por pierna", tip: "Pie trasero en una silla, 90 s de descanso por ronda" },
    { name: "Elevaciones de rodillas colgado", sets: 4, reps: "6-8" },
    { name: "Hollow hold", sets: 4, reps: "30 s" },
    { name: "AMRAP 12': 5 dominadas, 10 flexiones, 15 sentadillas", sets: 1, reps: "máx rondas", tip: "Si se atascan las dominadas: 3 negativas de 4 s" },
  ],
  note:
    "Calentamiento 8': 2 rondas de 10 sentadillas, 8 escapulares colgado, 10 flexiones, 10 zancadas y 20 s de plancha. " +
    "Fuerza al 80\u00a0% y la intensidad para el AMRAP (apunta las rondas). Al final: 2×30 s colgado y estiramientos.",
};

/** Alternativa sin material para el día de pierna (~45 min). */
export const PIERNA_BW: typeof CROSSFIT_BW = {
  type: "fuerza",
  title: "CrossFit · piernas sin peso",
  minutes: 45,
  exercises: [
    { name: "Sentadilla búlgara lenta (3 s bajando)", sets: 4, reps: "10 por pierna", tip: "Pie trasero en una silla" },
    { name: "Zancadas alternas", sets: 3, reps: "12 por pierna" },
    { name: "Sentadilla con salto", sets: 4, reps: "8", tip: "Aterriza suave y en silencio" },
    { name: "Puente de glúteo a una pierna", sets: 3, reps: "12 por pierna", tip: "Aguanta 1 s arriba" },
    { name: "Sentadilla pistol asistida", sets: 3, reps: "5 por pierna", tip: "Agárrate a la barra o a un marco" },
    { name: "AMRAP 10': 15 sentadillas, 10 zancadas por pierna, 10 sentadillas con salto", sets: 1, reps: "máx rondas" },
  ],
  note:
    "Calentamiento 8': 2 rondas de 15 sentadillas, 10 zancadas, 10 puentes de glúteo, 30 s de jumping jacks y movilidad de cadera. " +
    "Descansa 60-90 s entre series. Al final: estiramientos de cuádriceps, isquios y glúteo.",
};

/** Cambios de entreno pedidos por Pedro para un día concreto (se aplican una vez). */
export const DAY_SWAPS: Record<string, typeof CROSSFIT_BW> = {
  "2026-12-21": CROSSFIT_BW,
  "2026-12-22": PIERNA_BW,
};

/** Alternativa sin material según el tipo de día. */
export const bodyweightFor = (title: string) => (/pierna/i.test(title) ? PIERNA_BW : CROSSFIT_BW);
