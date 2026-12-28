"use client";
import { useCallback, useEffect, useRef, useState } from "react";

// TypeScript aún no trae el tipo del reconocedor de voz, solo el de sus resultados.
type Recognizer = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};

const KEYBOARD = "Aquí no se puede dictar con este botón. Toca el texto y usa el micrófono del teclado: hace lo mismo.";
const ERRORS: Record<string, string> = {
  "not-allowed": "El micrófono no tiene permiso. Actívalo en los ajustes del navegador o usa el micrófono del teclado.",
  "audio-capture": "No se encuentra ningún micrófono.",
  network: "Para dictar hace falta internet. Lo que ya está escrito no se pierde.",
  "service-not-allowed": KEYBOARD,
  "language-not-supported": KEYBOARD,
};

function recognizer(): Recognizer | null {
  // En iPhone, el reconocedor no funciona en las apps añadidas a la pantalla de inicio (bug 225298 de WebKit).
  if ((navigator as { standalone?: boolean }).standalone) return null;
  const w = window as unknown as Record<string, (new () => Recognizer) | undefined>;
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return Ctor ? new Ctor() : null;
}

const join = (a: string, b: string) => (a.trim() && b.trim() ? `${a.trimEnd()} ${b.trim()}` : a || b.trim());

/** Dicta en español y va añadiendo lo que se oye al final del texto. `onText` recibe siempre el texto entero. */
export function useDictation(text: string, onText: (t: string) => void) {
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState("");
  const active = useRef<Recognizer | null>(null);
  const wanted = useRef(false);
  const latest = useRef({ text, onText });
  useEffect(() => {
    latest.current = { text, onText };
  });
  useEffect(() => () => {
    wanted.current = false;
    const r = active.current;
    if (!r) return;
    r.onresult = r.onerror = r.onend = null;
    r.abort();
    // Next puede conservar la pantalla y volver a enseñarla: que no se quede en "Escuchando".
    active.current = null;
    setListening(false);
  }, []);

  const start = useCallback(() => {
    if (active.current) return;
    setProblem("");
    const r = recognizer();
    if (!r) return setProblem(KEYBOARD);
    let base = latest.current.text;
    let current = base;
    let silent = 0; // tramos seguidos sin oír nada
    let heard = false;
    r.lang = "es-ES";
    r.interimResults = true;
    // Chrome en Android repite frases en modo continuo: allí se dicta por tramos, que se encadenan solos.
    r.continuous = !/android/i.test(navigator.userAgent);
    r.onresult = (e) => {
      heard = true;
      current = join(base, Array.from(e.results, (x) => x[0].transcript.trim()).filter(Boolean).join(" "));
      latest.current.onText(current);
    };
    r.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      wanted.current = false;
      setProblem(ERRORS[e.error] ?? "El dictado se ha cortado. Vuelve a intentarlo.");
    };
    r.onend = () => {
      base = current;
      silent = heard ? 0 : silent + 1;
      heard = false;
      if (wanted.current && silent < 3) {
        try {
          return r.start();
        } catch { /* no se puede reanudar: se da por terminado */ }
      }
      wanted.current = false;
      active.current = null;
      setListening(false);
    };
    try {
      r.start();
    } catch {
      return setProblem(KEYBOARD);
    }
    active.current = r;
    wanted.current = true;
    setListening(true);
  }, []);

  /** Deja de escuchar; lo último que se ha dicho aún llega un instante después. */
  const stop = useCallback(() => {
    wanted.current = false;
    active.current?.stop();
  }, []);

  return { listening, problem, start, stop };
}
