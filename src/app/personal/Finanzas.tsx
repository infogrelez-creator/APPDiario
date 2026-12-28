"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import DeleteButton from "@/components/DeleteButton";
import Icon from "@/components/Icon";
import WeekNav from "@/components/WeekNav";
import Thumb, { Empty } from "@/components/art/Thumb";
import { addMonths, byCategory, CATEGORIES, categoryOf, money, monthRange, parseAmount, signed, total, type Kind, type Movement, type NewMovement } from "@/lib/finance";
import { addDays } from "@/lib/gym";
import { getStore } from "@/lib/store";

const capital = (s: string) => s.replace(/^\p{L}/u, (c) => c.toUpperCase());
const dayName = (d: string, today: string) =>
  d === today ? "Hoy" : d === addDays(today, -1) ? "Ayer"
    : capital(new Date(`${d}T12:00:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "short" }));
const monthName = (m: string, today: string) =>
  capital(new Date(`${m}-15T12:00:00`).toLocaleDateString("es-ES", { month: "long", ...(m.slice(0, 4) !== today.slice(0, 4) && { year: "numeric" }) }));

export default function Finanzas({ today }: { today: string }) {
  const current = today.slice(0, 7);
  const [month, setMonth] = useState(current);
  const [data, setData] = useState<{ month: string; items: Movement[] } | null>(null);
  const [last, setLast] = useState<Movement | null>(null);
  const [error, setError] = useState("");
  const wanted = useRef(month);

  const load = useCallback(async () => {
    wanted.current = month;
    try {
      const items = await (await getStore()).movements(...monthRange(month));
      if (wanted.current !== month) return; // ya se ha pasado a otro mes
      setData({ month, items });
      setError("");
    } catch {
      setError("No se han podido cargar los movimientos. Vuelve a intentarlo.");
    }
  }, [month]);
  useEffect(() => {
    let off = () => {};
    let gone = false;
    getStore().then((s) => {
      if (gone) return;
      off = s.onTasksChange(load);
      load();
    });
    return () => {
      gone = true;
      off();
    };
  }, [load]);

  const save = async (m: NewMovement) => {
    try {
      setLast(await (await getStore()).addMovement(m));
    } catch {
      setError("No se ha podido guardar. Vuelve a intentarlo.");
      return false;
    }
    setError("");
    if (m.date.slice(0, 7) !== month) setMonth(m.date.slice(0, 7));
    else load();
    return true;
  };
  const remove = async (id: string) => {
    try {
      await (await getStore()).deleteMovement(id);
    } catch {
      setError("No se ha podido borrar. Vuelve a intentarlo.");
      return;
    }
    if (last?.id === id) setLast(null);
    load();
  };

  const items = data?.month === month ? data.items : null;
  const spent = items ? total(items, "gasto") : 0;
  const earned = items ? total(items, "ingreso") : 0;
  const cats = items ? byCategory(items, "gasto") : [];
  const days = [...new Set(items?.map((m) => m.date))];

  return (
    <>
      <Ask today={today} onSave={save} onStart={() => setLast(null)} />
      <div role="status">
        {last && (
          <p className="fin-saved">
            <span>Apuntado: {money(last.cents)} en {categoryOf(last.kind, last.category).name}</span>
            <button type="button" className="link" onClick={() => remove(last.id)}>Deshacer</button>
          </p>
        )}
      </div>
      {error && <p className="error-msg" role="alert">{error}</p>}

      <div className="fin-month">
        <WeekNav unit="Mes" label={monthName(month, today)} onPrev={() => setMonth(addMonths(month, -1))} onNext={month < current ? () => setMonth(addMonths(month, 1)) : undefined} />
      </div>

      {!items && !error && <p className="empty">Cargando…</p>}
      {items?.length === 0 && (
        <div className="list"><Empty kind="card" area="personal">{month === current ? "Aún no hay nada apuntado este mes." : "No hay nada apuntado ese mes."}</Empty></div>
      )}
      {items && items.length > 0 && (
        <>
          <dl className="stats fin-stats">
            <div className="wide"><dt>{earned >= spent ? "Te quedan" : "Has gastado de más"}</dt><dd>{money(Math.abs(earned - spent))}</dd></div>
            <div><dt>Ingresos</dt><dd>{money(earned)}</dd></div>
            <div><dt>Gastos</dt><dd>{money(spent)}</dd></div>
          </dl>

          {cats.length > 0 && (
            <>
              <h2 className="section">En qué se va</h2>
              <ul className="list">
                {cats.map((c) => (
                  <li key={c.key} className="row">
                    <Thumb kind={c.art} area="personal" />
                    <div className="grow">
                      <div className="fin-cat"><span className="title">{c.name}</span><b>{money(c.cents)}</b></div>
                      <div className="fin-bar" style={{ width: `${(c.cents / cats[0].cents) * 100}%` }} aria-hidden="true" />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          {days.map((d) => {
            const ms = items.filter((m) => m.date === d);
            const out = total(ms, "gasto");
            return (
              <section key={d}>
                <div className="section-row">
                  <h2 className="section">{dayName(d, today)}</h2>
                  {out > 0 && <span className="muted small">{money(out)} gastados</span>}
                </div>
                <div className="list">
                  {ms.map((m) => {
                    const c = categoryOf(m.kind, m.category);
                    return (
                      <div key={m.id} className="row">
                        <Thumb kind={c.art} area="personal" />
                        <div className="grow fin-move">
                          <div>
                            <div className="title">{m.note || c.name}</div>
                            <div className="sub">{m.note ? c.name : m.kind === "gasto" ? "Gasto" : "Ingreso"}</div>
                          </div>
                          <div className={`fin-amount ${m.kind}`}>{signed(m)}</div>
                        </div>
                        <DeleteButton name={`${m.note || c.name}, ${money(m.cents)}`} onDelete={() => remove(m.id)} />
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </>
      )}
    </>
  );
}

/** Apunta un movimiento con tres preguntas: qué ha sido, cuánto y en qué. */
function Ask({ today, onSave, onStart }: { today: string; onSave: (m: NewMovement) => Promise<boolean>; onStart: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [kind, setKind] = useState<Kind>("gasto");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [bad, setBad] = useState(false);
  const [saving, setSaving] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // Al cambiar de pregunta, el foco va a ella (en la segunda, al importe).
  useEffect(() => {
    if (moved.current && step !== 2) title.current?.focus({ preventScroll: true });
  }, [step]);
  const go = (s: 1 | 2 | 3) => {
    moved.current = true;
    setStep(s);
  };

  const cents = parseAmount(amount);
  const yesterday = addDays(today, -1);
  const other = date !== today && date !== yesterday;

  const start = (k: Kind) => {
    onStart();
    setKind(k);
    go(2);
  };
  const next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cents) return setBad(true);
    go(3);
  };
  const finish = async (category: string) => {
    if (!cents || saving) return;
    setSaving(true);
    const ok = await onSave({ kind, cents, date, category, note: note.trim() || null });
    setSaving(false);
    if (!ok) return;
    setAmount("");
    setNote("");
    setDate(today);
    go(1);
  };

  return (
    <section className="card ask" aria-label="Apuntar un movimiento">
      <div className="ask-top">
        {step > 1 && (
          <button type="button" className="iconbtn" aria-label="Volver a la pregunta anterior" onClick={() => go(step === 3 ? 2 : 1)}><Icon name="back" /></button>
        )}
        <h2 ref={title} tabIndex={-1}>
          {step === 1 ? "¿Qué quieres apuntar?" : step === 2 ? (kind === "gasto" ? "¿Cuánto has gastado?" : "¿Cuánto has ingresado?") : kind === "gasto" ? "¿En qué?" : "¿De dónde viene?"}
        </h2>
        {step === 3 && cents && <span className="ask-sum">{money(cents)}</span>}
      </div>

      {step === 1 && (
        <div className="ask-kinds">
          <button type="button" className="pick" onClick={() => start("gasto")}><Thumb kind="cart" area="personal" />Gasto</button>
          <button type="button" className="pick" onClick={() => start("ingreso")}><Thumb kind="invoice" area="personal" />Ingreso</button>
        </div>
      )}

      {step === 2 && (
        <form onSubmit={next}>
          <div className="ask-amount">
            <input autoFocus inputMode="decimal" autoComplete="off" enterKeyHint="next" placeholder="0,00" aria-label="Cantidad en euros"
              aria-invalid={bad} aria-describedby={bad ? "ask-bad" : undefined}
              value={amount} onChange={(e) => { setAmount(e.target.value); setBad(false); }} />
            <span aria-hidden="true">€</span>
          </div>
          {bad && <p id="ask-bad" className="error-msg" role="alert">Escribe una cantidad, por ejemplo 12,50.</p>}
          <div className="chips" role="group" aria-label="Qué día">
            <button type="button" className="chip" aria-pressed={date === today} onClick={() => setDate(today)}>Hoy</button>
            <button type="button" className="chip" aria-pressed={date === yesterday} onClick={() => setDate(yesterday)}>Ayer</button>
            <label className={`chip datechip ${other ? "on" : ""}`}>
              {other ? new Date(`${date}T12:00:00`).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "Otro día"}
              <input type="date" aria-label="Otro día" value={date} max={today} onChange={(e) => e.target.value && e.target.value <= today && setDate(e.target.value)} />
            </label>
          </div>
          <label className="field">
            <span>Nota (opcional)</span>
            <input value={note} maxLength={80} autoComplete="off" onChange={(e) => setNote(e.target.value)} placeholder={kind === "gasto" ? "Cena con amigos" : "Nómina de diciembre"} />
          </label>
          <button className="btn block">Siguiente</button>
        </form>
      )}

      {step === 3 && (
        <div className="ask-cats">
          {CATEGORIES[kind].map((c) => (
            <button key={c.key} type="button" className="pick" disabled={saving} onClick={() => finish(c.key)}><Thumb kind={c.art} area="personal" />{c.name}</button>
          ))}
        </div>
      )}
    </section>
  );
}
