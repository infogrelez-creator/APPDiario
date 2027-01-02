"use client";
import { api, googleEnabled, supabase, type CalEvent, type Client, type Fault, type Goal, type Idea, type Note, type Task } from "./supabase";
import { sortEvents, type Store } from "./store";
import { currentProfile } from "./profile";
import type { WeekPlan, Workout } from "./gym";
import type { Movement } from "./finance";
import type { FrSession, VocabItem, Writing } from "./frances";

const must = <T,>({ data, error }: { data: T | null; error: { message: string } | null }) => {
  if (error) throw new Error(error.message);
  return data as T;
};

/** Notion es solo de Grelez. */
const notion = (area: Task["area"] = "grelez") => area === "grelez" && currentProfile().business === "grelez";

export const cloudStore: Store = {
  mode: "cloud",
  async tasksFor(date) {
    return must(
      await supabase
        .from("tasks")
        .select("*")
        .is("event_id", null)
        .or(`due_date.eq.${date},and(due_date.lt.${date},done.eq.false)`)
        .order("priority", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true }),
    ) as Task[];
  },
  async addTask(t) {
    const task = must(await supabase.from("tasks").insert(t).select().single()) as Task;
    if (notion(task.area)) api("/api/notion", { taskId: task.id }).catch(() => {});
    return task;
  },
  async tasksBetween(from, to, areas) {
    let q = supabase.from("tasks").select("*").is("event_id", null).gte("due_date", from).lte("due_date", to);
    if (areas) q = q.in("area", areas);
    return must(await q.order("due_date").order("created_at")) as Task[];
  },
  async undated() {
    return must(
      await supabase.from("tasks").select("*").is("due_date", null).is("event_id", null).is("parent_id", null).eq("done", false)
        .order("created_at", { ascending: false }),
    ) as Task[];
  },
  async notes() {
    return must(await supabase.from("notes").select("*").is("date", null).order("updated_at", { ascending: false })) as Note[];
  },
  async dayNote(date) {
    return must(await supabase.from("notes").select("*").eq("date", date).order("created_at").limit(1).maybeSingle()) as Note | null;
  },
  async saveNote(n) {
    must(await supabase.from("notes").upsert({ ...n, updated_at: new Date().toISOString() }));
  },
  async deleteNote(id) {
    must(await supabase.from("notes").delete().eq("id", id));
  },
  async goals(weekStart) {
    return must(await supabase.from("goals").select("*").eq("week_start", weekStart).order("created_at")) as Goal[];
  },
  async saveGoal(g) {
    return must(await supabase.from("goals").upsert(g).select().single()) as Goal;
  },
  async deleteGoal(id) {
    must(await supabase.from("goals").delete().eq("id", id));
  },
  async movements(from, to) {
    return must(
      await supabase.from("movements").select("*").gte("date", from).lte("date", to)
        .order("date", { ascending: false }).order("created_at", { ascending: false }),
    ) as Movement[];
  },
  async addMovement(m) {
    return must(await supabase.from("movements").insert(m).select().single()) as Movement;
  },
  async deleteMovement(id) {
    must(await supabase.from("movements").delete().eq("id", id));
  },
  async updateTask(id, patch) {
    must(await supabase.from("tasks").update(patch).eq("id", id));
    if (notion() && ("done" in patch || "title" in patch || "due_date" in patch)) api("/api/notion", { taskId: id }).catch(() => {});
  },
  async deleteTask(id) {
    must(await supabase.from("tasks").delete().eq("id", id));
  },
  // Citas: en la base de datos o, con Google conectado, en su Calendar a través de /api/calendar.
  async events(date) {
    if (!googleEnabled) return sortEvents(must(await supabase.from("events").select("id,title,date,start,end,area").eq("date", date)) as CalEvent[]);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return (await api<{ events: CalEvent[] }>(`/api/calendar?date=${date}&tz=${encodeURIComponent(tz)}`)).events;
  },
  async addEvent(e) {
    if (!googleEnabled) return must(await supabase.from("events").insert(e).select("id,title,date,start,end,area").single()) as CalEvent;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return (await api<{ event: CalEvent }>("/api/calendar", { action: "create", event: e, tz })).event;
  },
  async deleteEvent(id) {
    if (googleEnabled) await api("/api/calendar", { action: "delete", id });
    else must(await supabase.from("events").delete().eq("id", id));
    must(await supabase.from("tasks").delete().eq("event_id", id));
  },
  async subtasks(eventId) {
    return must(await supabase.from("tasks").select("*").eq("event_id", eventId).order("created_at")) as Task[];
  },
  async workouts(from, to) {
    return must(
      await supabase.from("gym_workouts").select("*").gte("date", from).lte("date", to).order("date", { ascending: false }),
    ) as Workout[];
  },
  async saveWorkout(w) {
    return must(await supabase.from("gym_workouts").upsert(w).select().single()) as Workout;
  },
  async deleteWorkout(id) {
    must(await supabase.from("gym_workouts").delete().eq("id", id));
  },
  async plan(weekStart) {
    const row = must(await supabase.from("gym_plans").select("plan").eq("week_start", weekStart).maybeSingle()) as
      | { plan: WeekPlan }
      | null;
    return row?.plan ?? null;
  },
  async savePlan(p) {
    must(await supabase.from("gym_plans").upsert({ week_start: p.week_start, plan: p }, { onConflict: "user_id,week_start" }));
  },
  async frSessions(from, to) {
    return must(await supabase.from("fr_sessions").select("date,content,done,answers,minutes").gte("date", from).lte("date", to)) as FrSession[];
  },
  async saveFrSession(x) {
    must(await supabase.from("fr_sessions").upsert(x, { onConflict: "user_id,date" }));
  },
  async writings() {
    return must(await supabase.from("fr_writings").select("*").order("created_at", { ascending: false })) as Writing[];
  },
  async saveWriting(w) {
    return must(await supabase.from("fr_writings").upsert(w).select().single()) as Writing;
  },
  async vocab() {
    return must(await supabase.from("fr_vocab").select("*").order("added", { ascending: false })) as VocabItem[];
  },
  async addVocab(words) {
    must(await supabase.from("fr_vocab").upsert(words, { onConflict: "user_id,word", ignoreDuplicates: true }));
  },
  async setKnown(id, known) {
    must(await supabase.from("fr_vocab").update({ known }).eq("id", id));
  },
  async ideas() {
    return must(await supabase.from("ideas").select("*").order("created_at", { ascending: false })) as Idea[];
  },
  async addIdea(text) {
    return must(await supabase.from("ideas").insert({ text }).select().single()) as Idea;
  },
  async deleteIdea(id) {
    must(await supabase.from("ideas").delete().eq("id", id));
  },
  async faults() {
    return must(await supabase.from("faults").select("*").order("created_at", { ascending: false })) as Fault[];
  },
  async addFault(f) {
    return must(await supabase.from("faults").insert(f).select().single()) as Fault;
  },
  async updateFault(id, patch) {
    must(await supabase.from("faults").update(patch).eq("id", id));
  },
  async deleteFault(id) {
    must(await supabase.from("faults").delete().eq("id", id));
  },
  async clients() {
    return must(await supabase.from("clients").select("*").order("name")) as Client[];
  },
  async client(id) {
    return must(await supabase.from("clients").select("*").eq("id", id).maybeSingle()) as Client | null;
  },
  async saveClient(id, input) {
    const row = { ...input, met_when: input.met_when || null, updated_at: new Date().toISOString() };
    const q = id ? supabase.from("clients").update(row).eq("id", id) : supabase.from("clients").insert(row);
    return must(await q.select().single()) as Client;
  },
  async deleteClient(id) {
    must(await supabase.from("clients").delete().eq("id", id));
  },
  onTasksChange(cb) {
    const ch = supabase
      .channel(`tasks-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tasks" }, cb)
      .on("postgres_changes", { event: "*", schema: "public", table: "events" }, cb)
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  },
};
