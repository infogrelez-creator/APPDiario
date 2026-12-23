"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import Tabs from "@/components/Tabs";
import type { PlanDay } from "@/lib/gym";

/* ───────────── Música ───────────── */

const MUSIC_KEY = "diaadia:music";

function musicQuery(day: PlanDay | undefined) {
  const t = `${day?.title ?? ""}`.toLowerCase();
  if (day?.type === "carrera") return "running 170 bpm";
  if (day?.type === "rocodromo") return "climbing motivation";
  if (t.includes("crossfit")) return "crossfit workout";
  if (t.includes("pierna")) return "leg day workout";
  return "gym motivation hard";
}

/** Playlist por defecto: "Beast Mode" de Spotify. */
const DEFAULT_PLAYLIST = "https://open.spotify.com/playlist/37i9dQZF1DX76Wlfdnj7AP";

/** Convierte un enlace de Spotify o YouTube en su reproductor incrustado. */
export function toEmbed(link: string): string | null {
  try {
    const u = new URL(link);
    if (u.hostname === "open.spotify.com") {
      const m = u.pathname.match(/(playlist|album|track|artist)\/([A-Za-z0-9]+)/);
      return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0` : null;
    }
    if (/(^|\.)youtube\.com$/.test(u.hostname) || u.hostname === "youtu.be") {
      const list = u.searchParams.get("list");
      if (list) return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(list)}`;
      const v = u.hostname === "youtu.be" ? u.pathname.slice(1) : u.searchParams.get("v");
      return v ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}` : null;
    }
  } catch { /* enlace no válido */ }
  return null;
}

/** Reproductor dentro de la app: tu playlist (Spotify o YouTube) o una por defecto. */
export function Music({ day }: { day: PlanDay | undefined }) {
  const [mine, setMine] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- leer preferencias guardadas
    setMine(localStorage.getItem(MUSIC_KEY));
  }, []);
  const q = musicQuery(day);
  const embed = toEmbed(mine ?? DEFAULT_PLAYLIST);
  const isYT = embed?.includes("youtube");
  const save = () => {
    const v = draft.trim();
    if (v && !toEmbed(v)) { setErr(true); return; }
    if (v) localStorage.setItem(MUSIC_KEY, v);
    else localStorage.removeItem(MUSIC_KEY);
    setMine(v || null);
    setErr(false);
    setEditing(false);
  };

  return (
    <div className="music">
      <div className="music-row">
        <div>
          <b>Música para entrenar</b>
          <span className="sub">{mine ? "Tu playlist" : "Beast Mode (Spotify)"}</span>
        </div>
        <button className="btn sec" aria-expanded={editing} onClick={() => { setDraft(mine ?? ""); setEditing(!editing); }}>
          {mine ? "Cambiar" : "Poner la mía"}
        </button>
      </div>
      {editing && (
        <>
          <div className="add">
            <input value={draft} onChange={(e) => { setDraft(e.target.value); setErr(false); }}
              placeholder="Enlace de Spotify o YouTube" aria-label="Enlace de tu playlist" aria-invalid={err} />
            <button className="btn sec" onClick={save}>Guardar</button>
          </div>
          <p className={`hint ${err ? "error-msg" : ""}`} role={err ? "alert" : undefined}>
            {err ? "Ese enlace no vale: pega uno de una playlist de Spotify o de YouTube." : "En Spotify, toca Compartir y luego Copiar enlace. Déjalo vacío para volver a la de por defecto."}
          </p>
          <a className="link" href={`https://open.spotify.com/search/${encodeURIComponent(q)}/playlists`} target="_blank" rel="noreferrer">Buscar playlists</a>
        </>
      )}
      {embed && (
        <iframe
          className={`player ${isYT ? "yt" : ""}`}
          src={embed}
          title="Reproductor de música"
          loading="lazy"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        />
      )}
    </div>
  );
}

/* ───────────── Temporizador ───────────── */

type Mode = "crono" | "emom" | "amrap" | "descanso";
const PRESETS: Record<Mode, { label: string; min: number }> = {
  crono: { label: "Crono", min: 0 },
  emom: { label: "EMOM", min: 10 },
  amrap: { label: "AMRAP", min: 12 },
  descanso: { label: "Descanso", min: 1.5 },
};

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Temporizador con pitidos: cuenta atrás 3-2-1 antes de cada minuto (EMOM) y al final. */
export function Timer({ day, onActive }: { day: PlanDay | undefined; onActive: (active: boolean) => void }) {
  const crossfit = /crossfit/i.test(day?.title ?? "");
  const emomEx = (day?.exercises ?? []).filter((e) => e.name.startsWith("EMOM")).map((e) => e.name.split("·")[1]?.replace(/\(.*\)/, "").trim() ?? e.name);
  const [open, setOpen] = useState(crossfit);
  const [sessionAt, setSessionAt] = useState<number | null>(null);
  const [laps, setLaps] = useState<number[]>([]);
  const [mode, setMode] = useState<Mode>(crossfit ? "crono" : "emom");
  const [mins, setMins] = useState(crossfit ? 0 : PRESETS.emom.min);
  const [seenCf, setSeenCf] = useState(crossfit);
  if (crossfit && !seenCf) {
    // Si el día pasa a ser CrossFit (cambio de entreno), abre el reloj en modo cronómetro.
    setSeenCf(true); setOpen(true); setMode("crono"); setMins(0);
  }
  const [startAt, setStartAt] = useState<number | null>(null);
  const [pausedAt, setPausedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [rounds, setRounds] = useState(0);
  const ctx = useRef<AudioContext | null>(null);
  const lastBeep = useRef(-1);
  const run = useRef(0); // cambia al reiniciar: anula un arranque que aún espera al audio
  const lock = useRef<{ release: () => Promise<void> } | null>(null);

  const total = mode === "crono" ? Infinity : mins * 60;
  const elapsed = startAt ? ((pausedAt ?? now) - startAt) / 1000 : 0;
  const left = Math.max(0, total - elapsed);
  const running = startAt !== null && pausedAt === null && left > 0;
  const minute = Math.min(Math.floor(elapsed / 60) + 1, Math.ceil(mins));
  const inMin = 60 - (elapsed % 60);
  const active = startAt !== null && left > 0;
  useEffect(() => {
    onActive(active);
    return () => onActive(false);
  }, [active, onActive]);

  const beep = (freq: number, dur: number) => {
    const c = ctx.current;
    if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.value = freq; o.type = "square";
    g.gain.setValueAtTime(0.25, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  };

  useEffect(() => {
    if (!running && !sessionAt) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [running, sessionAt]);

  // Pitidos: 3-2-1 cortos y uno largo al cambiar de minuto (EMOM) o al terminar.
  useEffect(() => {
    if (!startAt || pausedAt) return;
    const sec = Math.floor(elapsed);
    if (sec === lastBeep.current) return;
    const toEnd = total - elapsed;
    const toMin = mode === "emom" ? 60 - (elapsed % 60) : Infinity;
    const toNext = Math.min(toEnd, toMin);
    if (toEnd <= 0.05) { lastBeep.current = sec; beep(880, 1.2); navigator.vibrate?.([300, 100, 300]); lock.current?.release().catch(() => {}); return; }
    if (toNext <= 3.05 && toNext > 0.2) { lastBeep.current = sec; beep(660, 0.15); }
    else if (mode === "emom" && sec > 0 && sec % 60 === 0) { lastBeep.current = sec; beep(990, 0.6); navigator.vibrate?.(200); }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo depende del tiempo
  }, [now]);

  const start = async () => {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx.current ??= new AC();
    const id = ++run.current;
    await ctx.current.resume();
    if (id !== run.current) return;
    const t = Date.now();
    if (pausedAt && startAt) { setStartAt(startAt + (t - pausedAt)); setPausedAt(null); }
    else { setStartAt(t); setRounds(0); setLaps([]); lastBeep.current = -1; beep(990, 0.6); }
    setSessionAt((v) => v ?? t);
    setNow(t);
    try {
      const wl = (navigator as unknown as { wakeLock?: { request: (k: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock;
      lock.current = (await wl?.request("screen")) ?? null;
    } catch { /* la pantalla puede apagarse */ }
  };
  const pause = () => setPausedAt(Date.now());
  const reset = () => { run.current++; setStartAt(null); setPausedAt(null); setRounds(0); setLaps([]); };
  const pick = (m: Mode) => { reset(); setMode(m); setMins(PRESETS[m].min); };

  if (!open) {
    return (
      <button className="btn sec block" aria-expanded={false} onClick={() => setOpen(true)}>Temporizador EMOM / AMRAP</button>
    );
  }

  const done = startAt !== null && left <= 0;
  const emomNow = mode === "emom" && emomEx.length ? emomEx[(minute - 1) % emomEx.length] : null;
  const step = mode === "descanso" ? 0.5 : 1;
  // Una sola acción principal: marcar vuelta o ronda si se puede; si no, empezar, pausar o seguir.
  const counting = running && (mode === "crono" || mode === "amrap");

  return (
    <div className="timer">
      <div className="tm-top">
        <Tabs label="Modo del temporizador" options={(Object.keys(PRESETS) as Mode[]).map((m) => [m, PRESETS[m].label] as const)} value={mode} onChange={pick} />
        <button className="iconbtn" aria-label="Cerrar temporizador" onClick={() => { reset(); setSessionAt(null); lock.current?.release().catch(() => {}); setOpen(false); }}><Icon name="x" /></button>
      </div>

      {sessionAt && (
        <div className="tm-session">Entreno total <b>{fmt((now - sessionAt) / 1000)}</b></div>
      )}

      {!startAt && mode !== "crono" && (
        <div className="tm-mins">
          <button className="btn sec square" aria-label="Menos tiempo" onClick={() => setMins(Math.max(step, mins - step))}><Icon name="minus" /></button>
          <span>{mode === "descanso" ? fmt(mins * 60) : `${mins} min`}</span>
          <button className="btn sec square" aria-label="Más tiempo" onClick={() => setMins(mins + step)}><Icon name="plus" /></button>
        </div>
      )}

      <div className="tm-clock" role="timer">{done ? "¡Hecho!" : mode === "crono" ? fmt(elapsed) : mode === "emom" && startAt ? fmt(inMin === 60 ? 0 : inMin) : fmt(left)}</div>
      <div className="tm-sub">
        {mode === "emom" && startAt && !done && <>Minuto {minute} de {mins}{emomNow ? ` · ${emomNow}` : ""} · quedan {fmt(left)}</>}
        {mode === "emom" && !startAt && "Pitido al empezar cada minuto y cuenta atrás 3-2-1"}
        {mode === "crono" && (laps.length ? `Vuelta ${laps.length + 1} · ${fmt(elapsed - (laps[laps.length - 1] ?? 0))}` : "Cronómetro: cuenta hacia arriba, marca vueltas por bloque")}
        {mode === "amrap" && `${rounds} ${rounds === 1 ? "ronda" : "rondas"}`}
        {mode === "descanso" && !startAt && "Descanso entre rondas"}
      </div>

      <div className="tm-btns">
        {!done && (running
          ? <button className={`btn ${counting ? "sec" : ""}`} onClick={pause}>Pausa</button>
          : <button className={`btn ${pausedAt ? "" : "sec"}`} onClick={start}>{pausedAt ? "Seguir" : "Empezar"}</button>)}
        {mode === "crono" && startAt && <button className={`btn ${running ? "" : "sec"}`} onClick={() => setLaps([...laps, elapsed])}>Vuelta</button>}
        {mode === "amrap" && startAt && <button className={`btn ${running ? "" : "sec"}`} onClick={() => setRounds(rounds + 1)}>+1 ronda</button>}
        {startAt && <button className="btn sec" onClick={reset}>Reiniciar</button>}
      </div>
      {laps.length > 0 && (
        <ol className="tm-laps">
          {laps.map((l, i) => <li key={i}><span>Vuelta {i + 1}</span><b>{fmt(l - (laps[i - 1] ?? 0))}</b><span className="muted">{fmt(l)}</span></li>)}
        </ol>
      )}
      <p className="hint tm-hint">Pon tu música y deja esta pantalla abierta: los pitidos suenan por encima.</p>
    </div>
  );
}
