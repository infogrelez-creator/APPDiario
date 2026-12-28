"use client";
import type { CalEvent, Client, Fault, Goal, Idea, Note, Task } from "./supabase";
import type { WeekPlan, Workout } from "./gym";
import type { Movement } from "./finance";
import type { FrSession, VocabItem, Writing } from "./frances";
import { sortEvents, sortTasks, visibleOn, type Store } from "./store";

const KEY = "diaadia:v1";
type DB = { tasks: Task[]; ideas: Idea[]; clients: Client[]; events: CalEvent[]; workouts: Workout[]; plans: WeekPlan[]; fr: FrSession[]; writings: Writing[]; vocab: VocabItem[]; goals: Goal[]; notes: Note[]; movements: Movement[]; faults: Fault[] };
const EVENT = "diaadia:tasks";

function read(): DB {
  try {
    return { tasks: [], ideas: [], clients: [], events: [], workouts: [], plans: [], fr: [], writings: [], vocab: [], goals: [], notes: [], movements: [], faults: [], ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return { tasks: [], ideas: [], clients: [], events: [], workouts: [], plans: [], fr: [], writings: [], vocab: [], goals: [], notes: [], movements: [], faults: [] };
  }
}
function write(db: DB, tasksChanged = false) {
  localStorage.setItem(KEY, JSON.stringify(db));
  if (tasksChanged) window.dispatchEvent(new Event(EVENT));
}
const now = () => new Date().toISOString();

export const localStore: Store = {
  mode: "local",
  async tasksFor(date) {
    return sortTasks(read().tasks.filter((t) => !t.event_id && visibleOn(t, date)));
  },
  async addTask(t) {
    const db = read();
    const task: Task = {
      id: crypto.randomUUID(),
      due_date: null,
      done: false,
      priority: null,
      priority_reason: null,
      parent_id: null,
      event_id: null,
      notion_page_id: null,
      created_at: now(),
      ...t,
    };
    db.tasks.push(task);
    write(db, true);
    return task;
  },
  async tasksBetween(from, to, areas) {
    return sortTasks(
      read().tasks.filter(
        (t) => !t.event_id && !!t.due_date && t.due_date >= from && t.due_date <= to && (!areas || areas.includes(t.area)),
      ),
    ).sort((a, b) => (a.due_date ?? "").localeCompare(b.due_date ?? ""));
  },
  async undated() {
    return read().tasks.filter((t) => !t.due_date && !t.event_id && !t.parent_id && !t.done).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async notes() {
    return read().notes.filter((n) => !n.date).sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  },
  async dayNote(date) {
    return read().notes.find((n) => n.date === date) ?? null;
  },
  async saveNote(n) {
    const db = read();
    const old = db.notes.find((x) => x.id === n.id);
    db.notes = [...db.notes.filter((x) => x.id !== n.id), { ...n, created_at: old?.created_at ?? now(), updated_at: now() }];
    write(db);
  },
  async deleteNote(id) {
    const db = read();
    db.notes = db.notes.filter((n) => n.id !== id);
    write(db);
  },
  async goals(weekStart) {
    return read().goals.filter((g) => g.week_start === weekStart).sort((a, b) => a.created_at.localeCompare(b.created_at));
  },
  async saveGoal(g) {
    const db = read();
    const saved: Goal = { created_at: now(), ...g, id: g.id ?? crypto.randomUUID() };
    db.goals = [...db.goals.filter((x) => x.id !== saved.id), saved];
    write(db, true);
    return saved;
  },
  async deleteGoal(id) {
    const db = read();
    db.goals = db.goals.filter((g) => g.id !== id);
    write(db, true);
  },
  async movements(from, to) {
    return read().movements.filter((m) => m.date >= from && m.date <= to)
      .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));
  },
  async addMovement(m) {
    const db = read();
    const saved: Movement = { ...m, id: crypto.randomUUID(), created_at: now() };
    db.movements.push(saved);
    write(db);
    return saved;
  },
  async deleteMovement(id) {
    const db = read();
    db.movements = db.movements.filter((m) => m.id !== id);
    write(db);
  },
  async updateTask(id, patch) {
    const db = read();
    db.tasks = db.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
    write(db, true);
  },
  async deleteTask(id) {
    const db = read();
    db.tasks = db.tasks.filter((t) => t.id !== id && t.parent_id !== id);
    write(db, true);
  },
  async events(date) {
    return sortEvents(read().events.filter((e) => e.date === date));
  },
  async addEvent(e) {
    const db = read();
    const ev = { ...e, id: crypto.randomUUID() };
    db.events.push(ev);
    write(db, true);
    return ev;
  },
  async deleteEvent(id) {
    const db = read();
    db.events = db.events.filter((e) => e.id !== id);
    db.tasks = db.tasks.filter((t) => t.event_id !== id);
    write(db, true);
  },
  async subtasks(eventId) {
    return sortTasks(read().tasks.filter((t) => t.event_id === eventId));
  },
  async workouts(from, to) {
    return read().workouts.filter((w) => w.date >= from && w.date <= to).sort((a, b) => b.date.localeCompare(a.date));
  },
  async saveWorkout(w) {
    const db = read();
    const saved: Workout = { created_at: now(), ...w, id: w.id ?? crypto.randomUUID() };
    db.workouts = [...db.workouts.filter((x) => x.id !== saved.id), saved];
    write(db, true);
    return saved;
  },
  async deleteWorkout(id) {
    const db = read();
    db.workouts = db.workouts.filter((w) => w.id !== id);
    write(db, true);
  },
  async plan(weekStart) {
    return read().plans.find((p) => p.week_start === weekStart) ?? null;
  },
  async savePlan(p) {
    const db = read();
    db.plans = [...db.plans.filter((x) => x.week_start !== p.week_start), p];
    write(db, true);
  },
  async frSessions(from, to) {
    return read().fr.filter((x) => x.date >= from && x.date <= to);
  },
  async saveFrSession(x) {
    const db = read();
    db.fr = [...db.fr.filter((y) => y.date !== x.date), x];
    write(db);
  },
  async writings() {
    return [...read().writings].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async saveWriting(w) {
    const db = read();
    const saved: Writing = { created_at: now(), ...w, id: w.id ?? crypto.randomUUID() };
    db.writings = [...db.writings.filter((x) => x.id !== saved.id), saved];
    write(db);
    return saved;
  },
  async vocab() {
    return [...read().vocab].sort((a, b) => b.added.localeCompare(a.added));
  },
  async addVocab(words) {
    const db = read();
    const have = new Set(db.vocab.map((v) => v.word.toLowerCase()));
    for (const w of words) if (!have.has(w.word.toLowerCase())) db.vocab.push({ ...w, id: crypto.randomUUID(), known: false, added: now() });
    write(db);
  },
  async setKnown(id, known) {
    const db = read();
    db.vocab = db.vocab.map((v) => (v.id === id ? { ...v, known } : v));
    write(db);
  },
  async ideas() {
    return [...read().ideas].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async addIdea(text) {
    const db = read();
    const idea = { id: crypto.randomUUID(), text, created_at: now() };
    db.ideas.push(idea);
    write(db);
    return idea;
  },
  async deleteIdea(id) {
    const db = read();
    db.ideas = db.ideas.filter((i) => i.id !== id);
    write(db);
  },
  async faults() {
    return [...read().faults].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },
  async addFault(f) {
    const db = read();
    const saved: Fault = { ...f, id: crypto.randomUUID(), fixed: false, created_at: now() };
    db.faults.push(saved);
    write(db);
    return saved;
  },
  async updateFault(id, patch) {
    const db = read();
    db.faults = db.faults.map((f) => (f.id === id ? { ...f, ...patch } : f));
    write(db);
  },
  async deleteFault(id) {
    const db = read();
    db.faults = db.faults.filter((f) => f.id !== id);
    write(db);
  },
  async clients() {
    return [...read().clients].sort((a, b) => a.name.localeCompare(b.name, "es"));
  },
  async client(id) {
    return read().clients.find((c) => c.id === id) ?? null;
  },
  async saveClient(id, input) {
    const db = read();
    const c: Client = { ...input, id: id ?? crypto.randomUUID(), updated_at: now() };
    db.clients = id ? db.clients.map((x) => (x.id === id ? c : x)) : [...db.clients, c];
    write(db);
    return c;
  },
  async deleteClient(id) {
    const db = read();
    db.clients = db.clients.filter((c) => c.id !== id);
    write(db);
  },
  onTasksChange(cb) {
    const onStorage = (e: StorageEvent) => e.key === KEY && cb();
    window.addEventListener(EVENT, cb);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, cb);
      window.removeEventListener("storage", onStorage);
    };
  },
};
