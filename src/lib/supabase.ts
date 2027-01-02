"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;

/** Cliente de Supabase. Solo existe cuando la nube está configurada (ver store.ts). */
export const supabase: SupabaseClient = URL_
  ? createBrowserClient(URL_, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  : (null as unknown as SupabaseClient);

/** Google (Calendar y Gmail) se conecta aparte: hace falta un cliente OAuth. */
export const googleEnabled = Boolean(URL_) && process.env.NEXT_PUBLIC_GOOGLE === "1";

export type Task = {
  id: string;
  title: string;
  area: "grelez" | "calendario" | "gym" | "frances" | "personal"; // "calendario" = antiguas tareas personales
  due_date: string | null;
  done: boolean;
  priority: number | null;
  priority_reason: string | null;
  parent_id: string | null;
  event_id: string | null;
  notion_page_id: string | null;
  created_at: string;
};

export type CalEvent = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  start: string | null; // HH:MM (null = todo el día)
  end: string | null;
  area: Task["area"] | null; // de qué sección viene (p. ej. gym)
};

/** Objetivo semanal (p. ej. "Leer 3 veces": target 3). */
export type Goal = { id: string; week_start: string; title: string; target: number; progress: number; created_at: string };

/** Nota de la agenda: con fecha es la nota de ese día; sin fecha, una nota suelta. */
export type Note = { id: string; text: string; date: string | null; created_at: string; updated_at: string };

export type Idea = { id: string; text: string; created_at: string };

/** Fallo en Grelez y su porqué, para arreglarlo más adelante. */
export type Fault = { id: string; text: string; why: string | null; fixed: boolean; created_at: string };

export type Client = {
  id: string;
  name: string;
  company: string | null;
  activity: string | null;
  phone: string | null;
  email: string | null;
  met_where: string | null;
  met_when: string | null;
  notes: string | null;
  updated_at: string;
};

export const today = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD local

/** Llama a una ruta /api con el token de sesión del usuario. */
export async function api<T>(path: string, body?: unknown): Promise<T> {
  if (!URL_) throw new Error("Se activará cuando conectemos la app (Claude, Notion y Google)");
  const { data } = await supabase.auth.getSession();
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token ?? ""}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? `Error ${res.status}`);
  return json as T;
}
