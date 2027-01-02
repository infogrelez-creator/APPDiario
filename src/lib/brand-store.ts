"use client";
/** Prendas y pedidos de Nuiblanche. Solo existen con cuenta, así que van siempre a Supabase. */
import { supabase } from "./supabase";

export const STAGES = ["idea", "patron", "muestra", "produccion", "venta"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_LABEL: Record<Stage, string> = { idea: "Idea", patron: "Patrón", muestra: "Muestra", produccion: "En producción", venta: "A la venta" };
export const SIZES = ["XS", "S", "M", "L", "XL", "Única"] as const;

export type Garment = {
  id: string; name: string; stage: Stage; stock: Partial<Record<string, number>>;
  price_cents: number | null; cost_cents: number | null; notes: string | null; created_at: string;
};
export type Order = {
  id: string; customer: string; items: string; cents: number | null; due_date: string | null; delivered: boolean; created_at: string;
};
export type NewOrder = Pick<Order, "customer" | "items" | "cents" | "due_date">;

const must = <T,>({ data, error }: { data: T | null; error: { message: string } | null }) => {
  if (error) throw new Error(error.message);
  return data as T;
};

export const brandStore = {
  async garments() { return must(await supabase.from("garments").select("*").order("created_at", { ascending: false })) as Garment[]; },
  async addGarment(name: string) { return must(await supabase.from("garments").insert({ name }).select().single()) as Garment; },
  async updateGarment(id: string, patch: Partial<Omit<Garment, "id" | "created_at">>) { must(await supabase.from("garments").update(patch).eq("id", id)); },
  async deleteGarment(id: string) { must(await supabase.from("garments").delete().eq("id", id)); },
  async orders() {
    return must(await supabase.from("orders").select("*").order("due_date", { nullsFirst: false }).order("created_at")) as Order[];
  },
  async addOrder(o: NewOrder) { return must(await supabase.from("orders").insert(o).select().single()) as Order; },
  async updateOrder(id: string, patch: Partial<Omit<Order, "id" | "created_at">>) { must(await supabase.from("orders").update(patch).eq("id", id)); },
  async deleteOrder(id: string) { must(await supabase.from("orders").delete().eq("id", id)); },
};
