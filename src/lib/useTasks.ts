"use client";
import { useCallback, useEffect, useState } from "react";
import { today, type Task } from "./supabase";
import { addDays } from "./gym";
import { getStore, type NewTask } from "./store";
import { useNow } from "./useNow";

/**
 * Tareas de un día (todas las secciones). Se recargan cuando cambian en cualquier sitio,
 * así lo que tachas en Grelez aparece tachado también en Calendario.
 */
export function useTasks(day?: string) {
  const now = useNow();
  const date = day ?? (now ? now.toLocaleDateString("sv-SE") : null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!date) return;
    const s = await getStore();
    setTasks(await s.tasksFor(date));
    setLoading(false);
  }, [date]);

  useEffect(() => {
    let off = () => {};
    getStore().then((s) => {
      off = s.onTasksChange(load);
      load();
    });
    return () => off();
  }, [load]);

  const add = async (title: string, area: Task["area"] = "grelez", extra: Partial<NewTask> = {}) => {
    const s = await getStore();
    await s.addTask({ title, area, due_date: date ?? today(), ...extra });
    load();
  };

  const toggle = async (task: Task) => {
    const done = !task.done;
    setTasks((ts) => ts.map((t) => (t.id === task.id ? { ...t, done } : t)));
    await (await getStore()).updateTask(task.id, { done });
  };

  const remove = async (task: Task) => {
    setTasks((ts) => ts.filter((t) => t.id !== task.id));
    await (await getStore()).deleteTask(task.id);
  };

  /** Deja la tarea para mañana (respecto a hoy, se mire el día que se mire). */
  const postpone = async (task: Task) => {
    await (await getStore()).updateTask(task.id, { due_date: addDays(today(), 1), priority: null, priority_reason: null });
    load();
  };

  return { tasks, loading, add, toggle, remove, postpone, reload: load };
}
