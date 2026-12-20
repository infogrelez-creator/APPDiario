"use client";
import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  const t = setInterval(cb, 60_000);
  return () => clearInterval(t);
};
const minute = () => Math.floor(Date.now() / 60_000);

/** Fecha actual en el cliente (null durante el prerender). Se actualiza cada minuto. */
export function useNow(): Date | null {
  const m = useSyncExternalStore(subscribe, minute, () => null);
  return m === null ? null : new Date(m * 60_000);
}
