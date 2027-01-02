"use client";
/**
 * Datos del Menú de Gym (platos, compra y calorías), con las mismas dos versiones que store.ts:
 * en el móvil (localStorage) o en Supabase. Va aparte porque no toca tareas ni calendario.
 */
import type { Dish, FoodLog, ShopItem } from "./food";
import { cloudEnabled } from "./store";
import { supabase } from "./supabase";

export interface FoodStore {
  dishes(from: string, to: string): Promise<Dish[]>;
  /** Guarda el plato de ese día y comida; si ya había uno, lo sustituye. */
  saveDish(d: Omit<Dish, "id">): Promise<void>;
  deleteDish(id: string): Promise<void>;
  shopping(): Promise<ShopItem[]>;
  addShopping(names: string[]): Promise<void>;
  setBought(id: string, done: boolean): Promise<void>;
  deleteShopping(ids: string[]): Promise<void>;
  /** Avisa cuando la otra persona de la casa cambia la lista. */
  onShoppingChange(cb: () => void): () => void;
  log(from: string, to: string): Promise<FoodLog[]>;
  addLog(entries: Omit<FoodLog, "id" | "created_at">[]): Promise<void>;
  deleteLog(id: string): Promise<void>;
  /** Objetivo de kcal al día; null si no hay. */
  goal(): Promise<number | null>;
  saveGoal(kcal: number | null): Promise<void>;
}

const KEY = "diaadia:menu:v1";
type DB = { dishes: Dish[]; shopping: ShopItem[]; log: FoodLog[]; goal: number | null };
function read(): DB {
  const empty: DB = { dishes: [], shopping: [], log: [], goal: null };
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return empty;
  }
}
const update = (fn: (db: DB) => Partial<DB>) => {
  const db = read();
  localStorage.setItem(KEY, JSON.stringify({ ...db, ...fn(db) }));
};
const stamp = () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString() });

const local: FoodStore = {
  async dishes(from, to) { return read().dishes.filter((d) => d.date >= from && d.date <= to); },
  async saveDish(d) {
    update((db) => ({ dishes: [...db.dishes.filter((x) => x.date !== d.date || x.meal !== d.meal), { ...d, id: crypto.randomUUID() }] }));
  },
  async deleteDish(id) { update((db) => ({ dishes: db.dishes.filter((d) => d.id !== id) })); },
  async shopping() { return read().shopping; },
  async addShopping(names) { update((db) => ({ shopping: [...db.shopping, ...names.map((name) => ({ ...stamp(), name, done: false }))] })); },
  async setBought(id, done) { update((db) => ({ shopping: db.shopping.map((i) => (i.id === id ? { ...i, done } : i)) })); },
  onShoppingChange() { return () => {}; },
  async deleteShopping(ids) { update((db) => ({ shopping: db.shopping.filter((i) => !ids.includes(i.id)) })); },
  async log(from, to) { return read().log.filter((l) => l.date >= from && l.date <= to); },
  async addLog(entries) { update((db) => ({ log: [...db.log, ...entries.map((e) => ({ ...e, ...stamp() }))] })); },
  async deleteLog(id) { update((db) => ({ log: db.log.filter((l) => l.id !== id) })); },
  async goal() { return read().goal; },
  async saveGoal(goal) { update(() => ({ goal })); },
};

const must = <T,>({ data, error }: { data: T | null; error: { message: string } | null }) => {
  if (error) throw new Error(error.message);
  return data as T;
};

const cloud: FoodStore = {
  async dishes(from, to) { return must(await supabase.from("food_dishes").select("*").gte("date", from).lte("date", to)) as Dish[]; },
  async saveDish(d) { must(await supabase.from("food_dishes").upsert(d, { onConflict: "user_id,date,meal" })); },
  async deleteDish(id) { must(await supabase.from("food_dishes").delete().eq("id", id)); },
  async shopping() { return must(await supabase.from("food_shopping").select("*").order("created_at")) as ShopItem[]; },
  async addShopping(names) { must(await supabase.from("food_shopping").insert(names.map((name) => ({ name })))); },
  async setBought(id, done) { must(await supabase.from("food_shopping").update({ done }).eq("id", id)); },
  onShoppingChange(cb) {
    const ch = supabase.channel(`compra-${crypto.randomUUID()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "food_shopping" }, cb).subscribe();
    // Con el móvil bloqueado se pierden avisos: al volver a la app se recarga.
    const back = () => { if (document.visibilityState === "visible") cb(); };
    document.addEventListener("visibilitychange", back);
    return () => { supabase.removeChannel(ch); document.removeEventListener("visibilitychange", back); };
  },
  async deleteShopping(ids) { must(await supabase.from("food_shopping").delete().in("id", ids)); },
  async log(from, to) {
    return must(await supabase.from("food_log").select("*").gte("date", from).lte("date", to).order("created_at")) as FoodLog[];
  },
  async addLog(entries) { must(await supabase.from("food_log").insert(entries)); },
  async deleteLog(id) { must(await supabase.from("food_log").delete().eq("id", id)); },
  async goal() {
    const row = must(await supabase.from("food_goal").select("kcal").maybeSingle()) as { kcal: number | null } | null;
    return row?.kcal ?? null;
  },
  async saveGoal(kcal) { must(await supabase.from("food_goal").upsert({ kcal }, { onConflict: "user_id" })); },
};

export const foodStore: FoodStore = cloudEnabled ? cloud : local;
