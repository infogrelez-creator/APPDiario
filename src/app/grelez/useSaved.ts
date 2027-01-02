"use client";
import { useCallback, useEffect, useState } from "react";

/** Una lista guardada en la cuenta: se vuelve a leer tras cada cambio, y los fallos se cuentan. */
export function useSaved<T>(read: () => Promise<T[]>) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => setItems(await read()), [read]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load().catch(() => setError("No se ha podido cargar. Mira si tienes conexión."));
  }, [load]);
  /** Devuelve si ha ido bien, para vaciar el formulario solo entonces. */
  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
      await load();
      setError("");
      return true;
    } catch {
      setError("No se ha podido guardar. Vuelve a intentarlo.");
      return false;
    }
  };
  return { items, error, run };
}
