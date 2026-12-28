"use client";
import { useCallback, useEffect, useRef } from "react";

/** Guarda solo, medio segundo después de dejar de escribir, y al momento si se sale de la app o de la pantalla. */
export function useAutosave(save: (text: string) => void) {
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const saver = useRef(save);
  useEffect(() => {
    saver.current = save;
  });

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const text = pending.current;
    pending.current = null;
    if (text !== null) saver.current(text);
  }, []);

  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  const change = (text: string) => {
    pending.current = text;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 500);
  };
  return { change, flush };
}
