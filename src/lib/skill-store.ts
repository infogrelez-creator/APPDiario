"use client";
/** Skills de Grelez, en el móvil (localStorage) o en Supabase, igual que food-store.ts. */
import { nameFromIdea, type Skill } from "./skills";
import { cloudEnabled } from "./store";
import { supabase } from "./supabase";

export type SkillPatch = Partial<Omit<Skill, "id" | "created_at" | "updated_at">>;

export interface SkillStore {
  /** Primero la última tocada. */
  list(): Promise<Skill[]>;
  get(id: string): Promise<Skill | null>;
  /** Crea la skill con la idea; el resto se rellena después. */
  add(idea: string): Promise<Skill>;
  update(id: string, patch: SkillPatch): Promise<void>;
  remove(id: string): Promise<void>;
}

const KEY = "diaadia:skills:v1";
const now = () => new Date().toISOString();
const read = (): Skill[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]");
  } catch {
    return [];
  }
};
const write = (skills: Skill[]) => localStorage.setItem(KEY, JSON.stringify(skills));

const local: SkillStore = {
  async list() { return read().sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
  async get(id) { return read().find((s) => s.id === id) ?? null; },
  async add(idea) {
    const at = now();
    const skill: Skill = { id: crypto.randomUUID(), name: nameFromIdea(idea), use_when: "", instructions: "", idea, created_at: at, updated_at: at };
    write([...read(), skill]);
    return skill;
  },
  async update(id, patch) { write(read().map((s) => (s.id === id ? { ...s, ...patch, updated_at: now() } : s))); },
  async remove(id) { write(read().filter((s) => s.id !== id)); },
};

const must = <T,>({ data, error }: { data: T | null; error: { message: string } | null }) => {
  if (error) throw new Error(error.message);
  return data as T;
};

const cloud: SkillStore = {
  async list() { return must(await supabase.from("skills").select("*").order("updated_at", { ascending: false })) as Skill[]; },
  async get(id) { return must(await supabase.from("skills").select("*").eq("id", id).maybeSingle()) as Skill | null; },
  async add(idea) { return must(await supabase.from("skills").insert({ idea, name: nameFromIdea(idea) }).select().single()) as Skill; },
  async update(id, patch) { must(await supabase.from("skills").update({ ...patch, updated_at: now() }).eq("id", id)); },
  async remove(id) { must(await supabase.from("skills").delete().eq("id", id)); },
};

export const skillStore: SkillStore = cloudEnabled ? cloud : local;
