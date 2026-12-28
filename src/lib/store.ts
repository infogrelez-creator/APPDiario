"use client";
/**
 * Capa de datos de la app. Dos implementaciones con la misma interfaz:
 * - local: guarda todo en el móvil (localStorage). Sirve para usar la app ya, sin conexiones.
 * - supabase: base de datos en la nube, sincronizada entre dispositivos y con Notion/Google.
 * Se usa Supabase automáticamente cuando están configuradas sus variables.
 */
import type { CalEvent, Client, Fault, Goal, Idea, Note, Task } from "./supabase";
import type { WeekPlan, Workout } from "./gym";
import type { Movement, NewMovement } from "./finance";
import type { FrSession, VocabItem, Word, Writing } from "./frances";

export type NewTask = Pick<Task, "title" | "area"> & Partial<Task>;
export type ClientInput = Omit<Client, "id" | "updated_at">;

export interface Store {
  mode: "local" | "cloud";
  tasksFor(date: string): Promise<Task[]>;
  addTask(t: NewTask): Promise<Task>;
  /** Tareas (sin subtareas) entre dos fechas, opcionalmente de unas secciones. */
  tasksBetween(from: string, to: string, areas?: Task["area"][]): Promise<Task[]>;
  /** Tareas sin fecha y sin hacer, de cualquier sección; primero la última apuntada. */
  undated(): Promise<Task[]>;
  /** Notas sueltas (sin fecha); primero la última tocada. */
  notes(): Promise<Note[]>;
  dayNote(date: string): Promise<Note | null>;
  /** Crea o actualiza: el id lo pone quien la escribe, así guardar dos veces seguidas no duplica. */
  saveNote(n: Pick<Note, "id" | "text" | "date">): Promise<void>;
  deleteNote(id: string): Promise<void>;
  goals(weekStart: string): Promise<Goal[]>;
  saveGoal(g: Omit<Goal, "id" | "created_at"> & { id?: string }): Promise<Goal>;
  deleteGoal(id: string): Promise<void>;
  /** Gastos e ingresos entre dos fechas, los más recientes primero. */
  movements(from: string, to: string): Promise<Movement[]>;
  addMovement(m: NewMovement): Promise<Movement>;
  deleteMovement(id: string): Promise<void>;
  updateTask(id: string, patch: Partial<Task>): Promise<void>;
  deleteTask(id: string): Promise<void>;
  events(date: string): Promise<CalEvent[]>;
  addEvent(e: Omit<CalEvent, "id">): Promise<CalEvent>;
  deleteEvent(id: string): Promise<void>;
  /** Subtareas de un evento del calendario. */
  subtasks(eventId: string): Promise<Task[]>;
  ideas(): Promise<Idea[]>;
  workouts(from: string, to: string): Promise<Workout[]>;
  saveWorkout(w: Omit<Workout, "id" | "created_at"> & { id?: string }): Promise<Workout>;
  deleteWorkout(id: string): Promise<void>;
  plan(weekStart: string): Promise<WeekPlan | null>;
  savePlan(p: WeekPlan): Promise<void>;
  frSessions(from: string, to: string): Promise<FrSession[]>;
  saveFrSession(s: FrSession): Promise<void>;
  writings(): Promise<Writing[]>;
  saveWriting(w: Omit<Writing, "id" | "created_at"> & { id?: string }): Promise<Writing>;
  vocab(): Promise<VocabItem[]>;
  addVocab(words: Word[]): Promise<void>;
  setKnown(id: string, known: boolean): Promise<void>;
  addIdea(text: string): Promise<Idea>;
  deleteIdea(id: string): Promise<void>;
  /** Fallos de Grelez; primero el último apuntado. */
  faults(): Promise<Fault[]>;
  addFault(f: Pick<Fault, "text" | "why">): Promise<Fault>;
  updateFault(id: string, patch: Partial<Omit<Fault, "id" | "created_at">>): Promise<void>;
  deleteFault(id: string): Promise<void>;
  clients(): Promise<Client[]>;
  client(id: string): Promise<Client | null>;
  saveClient(id: string | null, c: ClientInput): Promise<Client>;
  deleteClient(id: string): Promise<void>;
  /** Avisa cuando cambian las tareas (en otra pestaña, sección o dispositivo). */
  onTasksChange(cb: () => void): () => void;
}

export const cloudEnabled = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);

/** Tareas visibles un día: las de ese día y las atrasadas sin hacer. */
export const visibleOn = (t: Task, date: string) =>
  t.due_date === date || (!!t.due_date && t.due_date < date && !t.done);

export const sortEvents = (es: CalEvent[]) =>
  [...es].sort((a, b) => (a.start ?? "").localeCompare(b.start ?? ""));

/** "18:30 Reunión con Marta" → { start: "18:30", title: "Reunión con Marta" } */
export function parseQuick(text: string): { start: string | null; title: string } {
  const m = text.trim().match(/^(\d{1,2})(?:[:.h](\d{2}))?\s*h?\s+(.+)$/i);
  if (!m || Number(m[1]) > 23) return { start: null, title: text.trim() };
  return { start: `${m[1].padStart(2, "0")}:${m[2] ?? "00"}`, title: m[3].trim() };
}

export const addMinutes = (hhmm: string, mins: number) => {
  const [h, m] = hhmm.split(":").map(Number);
  const t = Math.min(h * 60 + m + mins, 23 * 60 + 59);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

/** Explica qué se va a guardar con lo que hay escrito en el campo rápido. */
export function quickHint(text: string, date: string, today: string) {
  const { start } = parseQuick(text);
  if (start) return `Cita de ${start} a ${addMinutes(start, 60)}`;
  if (date === today) return "Tarea para hoy";
  const d = new Date(`${date}T12:00:00`);
  return `Tarea para el ${d.toLocaleDateString("es-ES", { weekday: "long" })} ${d.getDate()}`;
}

export function sortTasks(ts: Task[]) {
  return [...ts].sort(
    (a, b) => (a.priority ?? 1e9) - (b.priority ?? 1e9) || a.created_at.localeCompare(b.created_at),
  );
}

let store: Store | null = null;
export async function getStore(): Promise<Store> {
  if (store) return store;
  store = cloudEnabled ? (await import("./store-cloud")).cloudStore : (await import("./store-local")).localStore;
  return store;
}
