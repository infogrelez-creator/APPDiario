"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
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
      <div className="tabs">
        {(["hoy", "vocabulario", "progreso"] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? "on frtab" : ""} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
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
  const [open, setOpen] = useState<Block | null>("noticias");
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
    if (b !== "escritura") setOpen(BLOCKS.find((x) => !done.includes(x.key))?.key ?? null);
  };

  if (error) return <div className="list"><div className="empty">{error}</div></div>;
  if (!session) return <div className="empty">Preparando tu sesión…</div>;
  const c = session.content;
  const pct = Math.min(100, (session.minutes / GOAL_MIN) * 100);

  return (
    <>
      <div className="frhead">
        <div className="frtop">
          <div><b>{racha}</b><span>{racha === 1 ? "día de racha" : "días de racha"}</span></div>
          <div><b>{session.minutes}<small>/{GOAL_MIN}</small></b><span>minutos hoy</span></div>
          <div><b>{c.level}</b><span>nivel</span></div>
        </div>
        <div className="frbar"><div style={{ width: `${pct}%` }} /></div>
        <div className="frsteps">
          {BLOCKS.map((b) => <i key={b.key} className={session.done.includes(b.key) ? "on" : ""} title={b.label} />)}
        </div>
      </div>
      {c.sample && (
        <p className="muted small" style={{ margin: "10px 4px 0" }}>
          Sesión de ejemplo. Cuando conectemos Claude, cada día a las 9:00 tendrás una nueva con noticias reales.
        </p>
      )}

      <div className="list" style={{ marginTop: 14 }}>
        {BLOCKS.map((b) => {
          const isDone = session.done.includes(b.key);
          return (
            <div key={b.key} className="event">
              <button className="row ev-head" onClick={() => setOpen(open === b.key ? null : b.key)}>
                <span className={`check ${isDone ? "on fr" : ""}`}>{isDone ? "✓" : ""}</span>
                <Thumb kind={BLOCK_ART[b.key]} area="frances" />
                <div className="grow">
                  <div className="title">{b.label}</div>
                  <div className="sub">{b.min} min</div>
                </div>
                <span className="muted">{open === b.key ? "▾" : "▸"}</span>
              </button>
              {open === b.key && (
                <div className="frblock">
                  {b.key === "noticias" && <Noticias c={c} />}
                  {b.key === "teoria" && <Teoria c={c} />}
                  {b.key === "gramatica" && (
                    <Gramatica c={c} answers={session.answers} onAnswer={(i, o) => update({ answers: { ...session.answers, [i]: o } })} />
                  )}
                  {b.key === "vocabulario" && <VocabHoy c={c} />}
                  {b.key === "escritura" && <Escritura c={c} date={today} onSaved={() => markDone("escritura")} />}
                  {!isDone && b.key !== "escritura" && (
                    <button className="btn frbtn" style={{ width: "100%", marginTop: 12 }} onClick={() => markDone(b.key)}>Hecho</button>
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
        <article key={a.title} className="article">
          <h3>{a.title}</h3>
          <div className="muted small">
            {a.url ? <a href={a.url} target="_blank" rel="noreferrer">{a.source} ↗</a> : a.source}
          </div>
          <p>{a.text}</p>
          <div className="qs">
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
    <>
      <h3 style={{ margin: "0 0 6px" }}>{c.theory.title}</h3>
      <p style={{ marginTop: 0 }}>{c.theory.body}</p>
      <ul className="examples">{c.theory.examples.map((e) => <li key={e}>{e}</li>)}</ul>
    </>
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
          <div key={i} className="exq">
            <div className="prompt">{i + 1}. {e.prompt}</div>
            <div className="chips wrap">
              {e.options.map((o, j) => (
                <button key={j} disabled={a !== undefined}
                  className={`chip opt ${a !== undefined && j === e.answer ? "right" : ""} ${a === j && j !== e.answer ? "wrong" : ""}`}
                  onClick={() => onAnswer(i, j)}>{o}</button>
              ))}
            </div>
            {a !== undefined && <div className="muted small">{e.explanation}</div>}
          </div>
        );
      })}
      {answered === c.exercises.length && <div className="ai frai"><b>{right}/{c.exercises.length}</b> correctas.</div>}
    </>
  );
}

function VocabHoy({ c }: { c: FrContent }) {
  const [saved, setSaved] = useState(false);
  return (
    <>
      <div className="vocab">
        {c.vocab.map((w) => (
          <div key={w.word}><b>{w.word}</b> <span className="muted">· {w.translation}</span><div className="small ex-it">{w.example}</div></div>
        ))}
      </div>
      <button className="btn ghost frghost" style={{ width: "100%", marginTop: 10 }} disabled={saved}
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
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  const submit = async () => {
    setBusy(true);
    setMsg(null);
    let correction: Correction | null = null;
    try {
      if (cloudEnabled) correction = (await api<{ correction: Correction }>("/api/frances/correct", { task: c.writing.task, text })).correction;
      else setMsg("Texto guardado. La corrección de Claude se activa cuando conectemos la app.");
      await (await getStore()).saveWriting({ date, task: c.writing.task, text, correction });
      setResult(correction);
      onSaved();
    } catch (e) {
      setMsg((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <>
      <p style={{ marginTop: 0 }}><b>Consigne :</b> {c.writing.task}</p>
      <label className="field">
        <textarea className="writing" value={text} onChange={(e) => setText(e.target.value)} placeholder="Écrivez votre texte ici…" lang="fr" spellCheck={false} />
      </label>
      <div className="muted small" style={{ margin: "-6px 4px 10px" }}>{words} / {c.writing.words} mots</div>
      <button className="btn frbtn" style={{ width: "100%" }} disabled={busy || words < 20} onClick={submit}>
        {busy ? "Claude está corrigiendo…" : "✦ Corregir con Claude"}
      </button>
      {msg && <div className="ai frai" style={{ marginTop: 10 }}>{msg}</div>}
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
        <div key={i} className="err">
          <s>{e.original}</s> → <b>{e.fix}</b>
          <div className="muted small">{e.why}</div>
        </div>
      ))}
      <p><b>Consejos:</b> {c.advice}</p>
      <details><summary>Texto corregido</summary><p lang="fr">{c.corrected}</p></details>
    </div>
  );
}

/* ───────────────────────── VOCABULARIO ───────────────────────── */

function Vocabulario() {
  const [items, setItems] = useState<VocabItem[] | null>(null);
  const [review, setReview] = useState<VocabItem[] | null>(null);
  const [show, setShow] = useState(false);
  const [q, setQ] = useState("");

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

  if (!items) return <div className="empty">Cargando…</div>;
  const pending = items.filter((v) => !v.known);

  if (review) {
    const v = review[0];
    if (!v) return (
      <div className="list"><div className="empty">Repaso terminado.<br /><button className="link frlink" onClick={() => setReview(null)}>Volver</button></div></div>
    );
    return (
      <>
        <p className="muted small" style={{ margin: "0 4px 8px" }}>Quedan {review.length}</p>
        <button className="flash" onClick={() => setShow(true)}>
          <b>{v.word}</b>
          {show ? <><span>{v.translation}</span><i>{v.example}</i></> : <span className="muted">Toca para ver la traducción</span>}
        </button>
        <div className="two" style={{ marginTop: 12 }}>
          <button className="btn ghost frghost" onClick={() => mark(v, false)}>Aún no</button>
          <button className="btn frbtn" onClick={() => mark(v, true)}>La sé</button>
        </div>
        <button className="link frlink" onClick={() => setReview(null)}>Salir del repaso</button>
      </>
    );
  }

  const shown = items.filter((v) => !q || `${v.word} ${v.translation}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="kpis fr">
        <div><b>{items.length}</b><span>palabras</span></div>
        <div><b>{items.length - pending.length}</b><span>dominadas</span></div>
      </div>
      <button className="btn frbtn big" disabled={!pending.length}
        onClick={() => { setReview([...pending].sort(() => Math.random() - 0.5).slice(0, 15)); setShow(false); }}>
        Repasar {Math.min(15, pending.length)} palabras
      </button>
      <div className="add" style={{ marginTop: 14 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar palabra…" type="search" />
      </div>
      <div className="list">
        {shown.length === 0 ? <Empty kind="vocab" area="frances">Guarda el vocabulario de cada sesión para repasarlo aquí.</Empty> : shown.map((v) => (
          <div key={v.id} className="row">
            <div className="grow"><div className="title">{v.word}</div><div className="sub">{v.translation}</div></div>
            <button className={`check ${v.known ? "on fr" : ""}`} onClick={() => mark(v, !v.known)} aria-label="Dominada">{v.known ? "✓" : ""}</button>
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

  if (!stats || !data) return <div className="empty">Cargando…</div>;
  return (
    <>
      <div className="kpis fr">
        <div><b>{stats.racha}</b><span>días de racha</span></div>
        <div><b>{stats.hours.toFixed(1).replace(".", ",")}</b><span>horas en total</span></div>
        <div><b>{stats.total ? Math.round((stats.right / stats.total) * 100) + "%" : "—"}</b><span>aciertos en gramática</span></div>
        <div><b>{stats.avg ? stats.avg.toFixed(1).replace(".", ",") : "—"}</b><span>nota media escrita /25</span></div>
      </div>

      <div className="section">Últimos 14 días · minutos</div>
      <div className="card">
        <div className="bars">
          {stats.days.map((x) => (
            <div key={x.d} className="bcol">
              <div className="btrack"><div className={`bfill fr ${x.min >= GOAL_MIN ? "ok" : ""}`} style={{ height: `${(x.min / GOAL_MIN) * 100}%` }} /></div>
              <span>{new Date(`${x.d}T12:00:00`).getDate()}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="section">Producciones escritas</div>
      <div className="list">
        {data.w.length === 0 ? <Empty kind="writing" area="frances">Aún no has escrito ningún texto.</Empty> : data.w.map((w) => (
          <details key={w.id} className="row wr">
            <summary>
              <div className="grow">
                <div className="title">{w.task.slice(0, 70)}…</div>
                <div className="sub">{new Date(`${w.date}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" })} · {w.text.split(/\s+/).length} palabras</div>
              </div>
              <b>{w.correction ? `${w.correction.score}/25` : "sin corregir"}</b>
            </summary>
            <p lang="fr" className="small">{w.text}</p>
            {w.correction && <CorrectionView c={w.correction} />}
          </details>
        ))}
      </div>
    </>
  );
}
