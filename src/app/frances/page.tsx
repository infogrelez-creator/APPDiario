"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Check, { Mark } from "@/components/Check";
import Icon from "@/components/Icon";
import Tabs from "@/components/Tabs";
import Top from "@/components/Top";
import Thumb, { Empty } from "@/components/art/Thumb";
import type { ArtKind } from "@/lib/illustrate";
import { useNow } from "@/lib/useNow";
import { cloudEnabled, getStore } from "@/lib/store";
import { api } from "@/lib/supabase";
import { addDays } from "@/lib/gym";
import {
  BLOCKS, GOAL_MIN, SAMPLE, minutesOf, streak,
  type Block, type Correction, type FrContent, type FrSession, type VocabItem, type Writing,
} from "@/lib/frances";

type Tab = "hoy" | "vocabulario" | "progreso";
const BLOCK_ART: Record<Block, ArtKind> = {
  noticias: "news", teoria: "book", gramatica: "grammar", vocabulario: "vocab", escritura: "writing",
};
const TASK_TITLE = "Sesión de francés (1 h)";

export default function Page() {
  const now = useNow();
  return (
    <main>
      <Top title="Francés" scene="frances" />
      {!now && <p className="empty">Cargando…</p>}
      {now && (
        <Suspense>
          <Frances today={now.toLocaleDateString("sv-SE")} />
        </Suspense>
      )}
    </main>
  );
}

function Frances({ today }: { today: string }) {
  const [tab, setTab] = useState<Tab>((useSearchParams().get("tab") as Tab) || "hoy");
  return (
    <>
      <Tabs label="Apartados de Francés" options={[["hoy", "Hoy"], ["vocabulario", "Vocabulario"], ["progreso", "Progreso"]]} value={tab} onChange={setTab} />
      {tab === "hoy" && <Hoy today={today} />}
      {tab === "vocabulario" && <Vocabulario />}
      {tab === "progreso" && <Progreso today={today} />}
    </>
  );
}

/** Crea (una vez) la tarea del día para que la sesión salga en Inicio y Calendario. */
async function ensureTask(date: string, done: boolean) {
  const s = await getStore();
  const t = (await s.tasksFor(date)).find((x) => x.area === "frances" && x.due_date === date);
  if (!t) await s.addTask({ title: TASK_TITLE, area: "frances", due_date: date, done });
  else if (t.done !== done) await s.updateTask(t.id, { done });
}

const sessionCache = new Map<string, Promise<FrSession>>();
function loadSession(date: string): Promise<FrSession> {
  if (!sessionCache.has(date)) {
    sessionCache.set(date, (async () => {
      const s = await getStore();
      const [existing] = await s.frSessions(date, date);
      if (existing) return existing;
      let content: FrContent = SAMPLE;
      if (cloudEnabled) content = (await api<{ content: FrContent }>("/api/frances/session", { date })).content;
      const fresh: FrSession = { date, content, done: [], answers: {}, minutes: 0 };
      await s.saveFrSession(fresh);
      await ensureTask(date, false);
      return fresh;
    })().catch((e) => { sessionCache.delete(date); throw e; }));
  }
  return sessionCache.get(date)!;
}

/* ───────────────────────── HOY ───────────────────────── */

function Hoy({ today }: { today: string }) {
  const [session, setSession] = useState<FrSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Block | null>(null);
  const rows = useRef<Partial<Record<Block, HTMLButtonElement | null>>>({});
  // Bloque recién abierto desde un botón que desaparece: recibe el foco y, si toca, sube arriba.
  const jump = useRef<{ key: Block; scroll: boolean } | null>(null);
  useEffect(() => {
    const j = jump.current;
    const row = j && rows.current[j.key];
    if (!row) return;
    jump.current = null;
    row.focus({ preventScroll: true });
    if (!j.scroll) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  }, [open]);
  const [racha, setRacha] = useState(0);

  useEffect(() => {
    loadSession(today).then(setSession).catch((e) => setError(e.message));
    getStore().then((s) => s.frSessions(addDays(today, -400), today)).then((all) => setRacha(streak(all, today)));
  }, [today]);

  const update = async (patch: Partial<FrSession>) => {
    if (!session) return;
    const next = { ...session, ...patch };
    next.minutes = minutesOf(next.done);
    setSession(next);
    await (await getStore()).saveFrSession(next);
    if (next.minutes >= GOAL_MIN) {
      await ensureTask(today, true);
      const all = await (await getStore()).frSessions(addDays(today, -400), today);
      setRacha(streak(all, today));
    }
  };
  const markDone = (b: Block) => {
    if (!session || session.done.includes(b)) return;
    const done = [...session.done, b];
    update({ done });
    // La redacción se queda abierta para leer la corrección.
    if (b === "escritura") return;
    const following = BLOCKS.find((x) => !done.includes(x.key))?.key ?? null;
    if (following) jump.current = { key: following, scroll: true };
    setOpen(following);
  };

  if (error) return <div className="list"><p className="empty error-msg" role="alert">{error}</p></div>;
  if (!session) return <p className="empty">Preparando tu sesión…</p>;
  const c = session.content;
  const pct = Math.min(100, (session.minutes / GOAL_MIN) * 100);
  const todo = BLOCKS.find((b) => !session.done.includes(b.key));

  return (
    <>
      <div className="panel">
        <div className="stats bare">
          <div><b>{racha}</b><span>{racha === 1 ? "día de racha" : "días de racha"}</span></div>
          <div><b>{session.minutes}<small>/{GOAL_MIN}</small></b><span>minutos hoy</span></div>
          <div><b>{c.level}</b><span>nivel</span></div>
        </div>
        <div className="fr-bar" role="progressbar" aria-label="Minutos de la sesión de hoy" aria-valuemin={0} aria-valuemax={GOAL_MIN} aria-valuenow={session.minutes}><div style={{ width: `${pct}%` }} /></div>
      </div>
      {!open && todo && (
        <button className="btn block" style={{ marginBottom: 12 }} onClick={() => { jump.current = { key: todo.key, scroll: false }; setOpen(todo.key); }}>
          {session.done.length ? "Seguir" : "Empezar"} con {todo.label}
        </button>
      )}
      {c.sample && (
        <p className="hint">Sesión de ejemplo. Cuando conectemos Claude, cada día a las 9:00 tendrás una nueva con noticias reales.</p>
      )}

      <div className="list">
        {BLOCKS.map((b) => {
          const isDone = session.done.includes(b.key);
          return (
            <div key={b.key} className="event">
              <button ref={(el) => { rows.current[b.key] = el; }} className="row" aria-expanded={open === b.key} onClick={() => setOpen(open === b.key ? null : b.key)}>
                <Mark on={isDone} />
                <Thumb kind={BLOCK_ART[b.key]} area="frances" />
                <span className="grow">
                  <span className="title">{b.label}</span>
                  <span className="sub">{b.min} min{isDone && <span className="sr">, hecho</span>}</span>
                </span>
                <Icon name="down" className="chevron" />
              </button>
              {open === b.key && (
                <div className="fr-block">
                  {b.key === "noticias" && <Noticias c={c} />}
                  {b.key === "teoria" && <Teoria c={c} />}
                  {b.key === "gramatica" && (
                    <Gramatica c={c} answers={session.answers} onAnswer={(i, o) => update({ answers: { ...session.answers, [i]: o } })} />
                  )}
                  {b.key === "vocabulario" && <VocabHoy c={c} />}
                  {b.key === "escritura" && <Escritura c={c} date={today} onSaved={() => markDone("escritura")} />}
                  {!isDone && b.key !== "escritura" && (
                    <button className="btn block" style={{ marginTop: 12 }} onClick={() => markDone(b.key)}>Hecho</button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function Noticias({ c }: { c: FrContent }) {
  return (
    <>
      {c.articles.map((a) => (
        <article key={a.title} className="article" lang="fr">
          <h3>{a.title}</h3>
          {a.url ? <a className="link" href={a.url} target="_blank" rel="noreferrer">{a.source}</a> : <div className="muted small">{a.source}</div>}
          <p>{a.text}</p>
          <div className="questions">
            <b>Compréhension</b>
            <ol>{a.questions.map((q) => <li key={q}>{q}</li>)}</ol>
          </div>
        </article>
      ))}
    </>
  );
}

function Teoria({ c }: { c: FrContent }) {
  return (
    <div lang="fr">
      <h3>{c.theory.title}</h3>
      <p>{c.theory.body}</p>
      <ul className="examples">{c.theory.examples.map((e) => <li key={e}>{e}</li>)}</ul>
    </div>
  );
}

function Gramatica({ c, answers, onAnswer }: { c: FrContent; answers: Record<number, number>; onAnswer: (i: number, o: number) => void }) {
  const right = c.exercises.filter((e, i) => answers[i] === e.answer).length;
  const answered = Object.keys(answers).length;
  return (
    <>
      {c.exercises.map((e, i) => {
        const a = answers[i];
        return (
          <fieldset key={i} className="exq">
            <legend lang="fr">{i + 1}. {e.prompt}</legend>
            <div className="chips">
              {e.options.map((o, j) => (
                <button key={j} disabled={a !== undefined} lang="fr"
                  className={`chip ${a !== undefined && j === e.answer ? "right" : ""} ${a === j && j !== e.answer ? "wrong" : ""}`}
                  onClick={() => onAnswer(i, j)}>{o}</button>
              ))}
            </div>
            {a !== undefined && (
              <div className="small" role="status">
                <span className={`verdict ${a === e.answer ? "ok" : "no"}`}>{a === e.answer ? "Correcto" : "Incorrecto"}</span>
                <span className="muted">{e.explanation}</span>
              </div>
            )}
          </fieldset>
        );
      })}
      {answered === c.exercises.length && <p className="questions"><b>{right}/{c.exercises.length}</b> correctas.</p>}
    </>
  );
}

function VocabHoy({ c }: { c: FrContent }) {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <div className="vocab">
        {c.vocab.map((w) => (
          <div key={w.word}><b lang="fr">{w.word}</b> · {w.translation}<span className="muted small" lang="fr"><i>{w.example}</i></span></div>
        ))}
      </div>
      <button className="btn sec block" disabled={saved}
        onClick={async () => { await (await getStore()).addVocab(c.vocab); setSaved(true); }}>
        {saved ? "Guardadas en tu vocabulario" : "Guardar en mi vocabulario"}
      </button>
    </>
  );
}

function Escritura({ c, date, onSaved }: { c: FrContent; date: string; onSaved: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Correction | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  const submit = async () => {
    setBusy(true);
    setMsg(null);
    setFailed(false);
    let correction: Correction | null = null;
    try {
      if (cloudEnabled) correction = (await api<{ correction: Correction }>("/api/frances/correct", { task: c.writing.task, text })).correction;
      else setMsg("Texto guardado. La corrección de Claude se activa cuando conectemos la app.");
      await (await getStore()).saveWriting({ date, task: c.writing.task, text, correction });
      setResult(correction);
      onSaved();
    } catch (e) {
      setMsg((e as Error).message);
      setFailed(true);
    }
    setBusy(false);
  };

  return (
    <>
      <p lang="fr"><b>Consigne :</b> {c.writing.task}</p>
      <div className="field">
        <textarea className="writing" value={text} onChange={(e) => setText(e.target.value)} placeholder="Écrivez votre texte ici…" aria-label="Tu texto en francés" lang="fr" spellCheck={false} />
      </div>
      <p className="hint">{words} / {c.writing.words} mots</p>
      <button className="btn block" disabled={busy || words < 20} onClick={submit}>
        {busy ? "Claude está corrigiendo…" : "Corregir con Claude"}
      </button>
      {msg && <p className={`questions ${failed ? "error-msg" : ""}`} role="status" style={{ margin: "12px 0 0" }}>{msg}</p>}
      {result && <CorrectionView c={result} />}
    </>
  );
}

function CorrectionView({ c }: { c: Correction }) {
  return (
    <div className="correction">
      <div className="score"><b>{c.score}</b>/25 <span className="muted small">nota estimada DALF</span></div>
      <p><b>Bien:</b> {c.strengths}</p>
      {c.errors.map((e, i) => (
        <div key={i} className="fix">
          <s lang="fr">{e.original}</s><b lang="fr">{e.fix}</b>
          <span className="muted small">{e.why}</span>
        </div>
      ))}
      <p><b>Consejos:</b> {c.advice}</p>
      <details><summary>Texto corregido<Icon name="down" className="chevron" /></summary><p lang="fr">{c.corrected}</p></details>
    </div>
  );
}

/* ───────────────────────── VOCABULARIO ───────────────────────── */

function Vocabulario() {
  const [items, setItems] = useState<VocabItem[] | null>(null);
  const [review, setReview] = useState<VocabItem[] | null>(null);
  const [show, setShow] = useState(false);
  const [q, setQ] = useState("");
  const focusKnown = useRef(false);

  const load = useCallback(async () => setItems(await (await getStore()).vocab()), []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load();
  }, [load]);

  const mark = async (v: VocabItem, known: boolean) => {
    await (await getStore()).setKnown(v.id, known);
    setShow(false);
    setReview((r) => (r ? r.slice(1) : r));
    load();
  };

  if (!items) return <p className="empty">Cargando…</p>;
  const pending = items.filter((v) => !v.known);

  if (review) {
    const v = review[0];
    if (!v) return (
      <div className="list"><div className="empty">Repaso terminado.<br /><button className="link" onClick={() => setReview(null)}>Volver</button></div></div>
    );
    return (
      <>
        <p className="hint">Quedan {review.length}</p>
        <button className="flash" aria-expanded={show} onClick={() => setShow(true)}>
          <b lang="fr">{v.word}</b>
          {show && <><span>{v.translation}</span><i lang="fr">{v.example}</i></>}
        </button>
        {show ? (
          <div className="two">
            <button className="btn sec" onClick={() => mark(v, false)}>Aún no</button>
            <button className="btn" onClick={() => mark(v, true)}
              ref={(el) => { if (el && focusKnown.current) { focusKnown.current = false; el.focus(); } }}>La sé</button>
          </div>
        ) : (
          <button className="btn block"
            onClick={(e) => { focusKnown.current = document.activeElement === e.currentTarget; setShow(true); }}>Ver traducción</button>
        )}
        <button className="link center" onClick={() => setReview(null)}>Salir del repaso</button>
      </>
    );
  }

  const shown = items.filter((v) => !q || `${v.word} ${v.translation}`.toLowerCase().includes(q.toLowerCase()));
  if (!items.length) return (
    <div className="list"><Empty kind="vocab" area="frances">Guarda el vocabulario de cada sesión para repasarlo aquí.</Empty></div>
  );
  return (
    <>
      <div className="stats two-up">
        <div><b>{items.length}</b><span>palabras</span></div>
        <div><b>{items.length - pending.length}</b><span>dominadas</span></div>
      </div>
      {pending.length > 0 && (
        <button className="btn block" style={{ marginBottom: 18 }}
          onClick={() => { setReview([...pending].sort(() => Math.random() - 0.5).slice(0, 15)); setShow(false); }}>
          {pending.length === 1 ? "Repasar 1 palabra" : `Repasar ${Math.min(15, pending.length)} palabras`}
        </button>
      )}
      <div className="add">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar palabra…" aria-label="Buscar palabra" type="search" />
      </div>
      <div className="list">
        {shown.length === 0 ? <Empty kind="vocab" area="frances">Sin resultados.</Empty> : shown.map((v) => (
          <div key={v.id} className="row">
            <div className="grow"><div className="title" lang="fr">{v.word}</div><div className="sub">{v.translation}</div></div>
            <Check on={v.known} label={`Dominada: ${v.word}`} onClick={() => mark(v, !v.known)} />
          </div>
        ))}
      </div>
    </>
  );
}

/* ───────────────────────── PROGRESO ───────────────────────── */

function Progreso({ today }: { today: string }) {
  const [data, setData] = useState<{ s: FrSession[]; w: Writing[] } | null>(null);
  useEffect(() => {
    getStore().then(async (st) => setData({ s: await st.frSessions(addDays(today, -400), today), w: await st.writings() }));
  }, [today]);

  const stats = useMemo(() => {
    if (!data) return null;
    const by = new Map(data.s.map((x) => [x.date, x]));
    const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).map((d) => ({ d, min: by.get(d)?.minutes ?? 0 }));
    let right = 0, total = 0;
    for (const x of data.s) x.content.exercises.forEach((e, i) => { if (x.answers[i] !== undefined) { total++; if (x.answers[i] === e.answer) right++; } });
    const scored = data.w.filter((w) => w.correction);
    return {
      racha: streak(data.s, today),
      hours: data.s.reduce((n, x) => n + x.minutes, 0) / 60,
      days, right, total,
      avg: scored.length ? scored.reduce((n, w) => n + w.correction!.score, 0) / scored.length : null,
    };
  }, [data, today]);

  if (!stats || !data) return <p className="empty">Cargando…</p>;
  return (
    <>
      <div className="stats two-up">
        <div><b>{stats.racha}</b><span>{stats.racha === 1 ? "día de racha" : "días de racha"}</span></div>
        <div><b>{stats.hours.toFixed(1).replace(".", ",")}</b><span>horas en total</span></div>
        <div><b>{stats.total ? Math.round((stats.right / stats.total) * 100) + "\u00a0%" : "—"}</b><span>aciertos en gramática</span></div>
        <div><b>{stats.avg ? stats.avg.toFixed(1).replace(".", ",") : "—"}</b><span>nota media escrita /25</span></div>
      </div>

      {stats.days.some((x) => x.min > 0) && (
        <>
          <h2 className="section">Últimos 14 días · minutos</h2>
          <div className="card">
            <div className="bars dense" role="img" aria-label={`Minutos de los últimos 14 días: ${stats.days.map((x) => x.min).join(", ")}`}>
              {stats.days.map((x) => (
                <div key={x.d} className="bcol">
                  <div className="btrack"><div className={`bfill ${x.min >= GOAL_MIN ? "ok" : ""}`} style={{ height: `${(x.min / GOAL_MIN) * 100}%` }} /></div>
                  <span>{new Date(`${x.d}T12:00:00`).getDate()}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      <h2 className="section">Producciones escritas</h2>
      <div className="list">
        {data.w.length === 0 ? <Empty kind="writing" area="frances">Aún no has escrito ningún texto.</Empty> : data.w.map((w) => (
          <details key={w.id} className="writing-row">
            <summary>
              <span className="grow">
                <span className="title" lang="fr">{w.task.length > 70 ? `${w.task.slice(0, 70)}…` : w.task}</span>
                <span className="sub">{new Date(`${w.date}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" })} · {w.text.split(/\s+/).length} palabras · {w.correction ? `${w.correction.score}/25` : "sin corregir"}</span>
              </span>
              <Icon name="down" className="chevron" />
            </summary>
            <p lang="fr">{w.text}</p>
            {w.correction && <CorrectionView c={w.correction} />}
          </details>
        ))}
      </div>
    </>
  );
}
