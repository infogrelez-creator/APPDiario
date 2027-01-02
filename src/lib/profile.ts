"use client";
/** Quién usa la app: su nombre, su empresa y las secciones que quiere ver. */
import { createContext, useContext } from "react";
import { cloudEnabled } from "./store";
import { supabase } from "./supabase";

export type Business = "grelez" | "nuiblanche";
export type Section = "grelez" | "calendario" | "personal" | "gym" | "frances";
export type Mate = { user_id: string; name: string };
export type Profile = {
  user_id: string | null;
  name: string;
  business: Business;
  /** "grelez" es la sección de la empresa, se llame como se llame. */
  sections: Section[];
  /** Nivel, material y objetivo, para el entrenador. */
  gym_about: string;
  /** Las otras personas de la casa. */
  mates: Mate[];
};

export const BUSINESS_NAME: Record<Business, string> = { grelez: "Grelez", nuiblanche: "Nuiblanche" };
export const ALL_SECTIONS: Section[] = ["grelez", "calendario", "personal", "gym", "frances"];
export const sectionName = (s: Section, business: Business) =>
  ({ grelez: BUSINESS_NAME[business], calendario: "Calendario", personal: "Personal", gym: "Gym", frances: "Francés" })[s];

/** Sin cuentas (modo local), la app es la de Pedro. */
export const LOCAL_PROFILE: Profile = { user_id: null, name: "Pedro", business: "grelez", sections: ALL_SECTIONS, gym_about: "", mates: [] };

// Para el código que no es de React (planes de gym, sincronización). Lo fija AuthGate antes de pintar la app.
let current = LOCAL_PROFILE;
export const currentProfile = () => current;
export const setCurrentProfile = (p: Profile) => { current = p; };

type Ctx = { profile: Profile; save: (patch: Partial<Pick<Profile, "name" | "sections" | "gym_about">>) => Promise<void> };
export const ProfileContext = createContext<Ctx>({ profile: LOCAL_PROFILE, save: async () => {} });
export const useProfile = () => useContext(ProfileContext).profile;
export const useSaveProfile = () => useContext(ProfileContext).save;

/** Perfil de la cuenta con la que se ha entrado; null si no tiene. */
export async function loadProfile(): Promise<Profile | null> {
  const [me, mates] = await Promise.all([
    supabase.from("profiles").select("user_id,name,business,sections,gym_about").maybeSingle(),
    supabase.rpc("housemates"),
  ]);
  if (me.error ?? mates.error) throw new Error((me.error ?? mates.error)!.message);
  return me.data ? { ...(me.data as Omit<Profile, "mates">), mates: (mates.data ?? []) as Mate[] } : null;
}

export const hasAccounts = cloudEnabled;
