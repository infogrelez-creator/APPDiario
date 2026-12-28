"use client";
import { useEffect, useState } from "react";
import Check from "@/components/Check";
import DeleteButton from "@/components/DeleteButton";
import Icon from "@/components/Icon";
import Thumb, { Empty } from "@/components/art/Thumb";
import { artFor } from "@/lib/illustrate";
import { getStore } from "@/lib/store";
import type { Fault } from "@/lib/supabase";

type Texts = Pick<Fault, "text" | "why">;

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("es-ES", {
    day: "numeric", month: "short",
    ...(iso.slice(0, 4) !== String(new Date().getFullYear()) && { year: "numeric" }),
  });

/** Registro de fallos: qué ha fallado y por qué, para arreglarlo más adelante sin tener que recordarlo. */
export default function Fallos() {
  const [faults, setFaults] = useState<Fault[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getStore().then((s) => s.faults()).then(setFaults)
      .catch(() => setError("No se han podido cargar los fallos. Vuelve a intentarlo."));
  }, []);

  /** Guarda y, solo si ha ido bien, lo enseña en la lista. */
  const attempt = async (run: () => Promise<void>, message: string) => {
    try {
      await run();
      setError("");
      return true;
    } catch {
      setError(message);
      return false;
    }
  };
  const add = (t: Texts) => attempt(async () => {
    const saved = await (await getStore()).addFault(t);
    setFaults((fs) => [saved, ...(fs ?? [])]);
  }, "No se ha podido guardar. Vuelve a intentarlo.");
  const update = (id: string, patch: Partial<Omit<Fault, "id" | "created_at">>) => attempt(async () => {
    await (await getStore()).updateFault(id, patch);
    setFaults((fs) => fs && fs.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  }, "No se ha podido guardar. Vuelve a intentarlo.");
  const remove = (id: string) => attempt(async () => {
    await (await getStore()).deleteFault(id);
    setFaults((fs) => fs && fs.filter((f) => f.id !== id));
  }, "No se ha podido borrar. Vuelve a intentarlo.");

  const open = faults?.filter((f) => !f.fixed) ?? [];
  const fixed = faults?.filter((f) => f.fixed) ?? [];
  const row = (f: Fault) => (
    <FaultRow key={f.id} fault={f} onToggle={() => update(f.id, { fixed: !f.fixed })}
      onSave={(t) => update(f.id, t)} onDelete={() => remove(f.id)} />
  );

  return (
    <>
      <div className="card"><FaultForm submitLabel="Apuntar fallo" onSubmit={add} /></div>
      <div role="alert">{error && <p className="error-msg fault-error">{error}</p>}</div>

      <h2 className="section">Por arreglar{open.length > 0 && ` · ${open.length}`}</h2>
      <div className="list">
        {faults === null ? (
          !error && <p className="empty">Cargando…</p>
        ) : open.length === 0 ? (
          <Empty kind="fault" area="grelez">{fixed.length ? "Todo arreglado." : "Aún no hay fallos apuntados."}</Empty>
        ) : open.map(row)}
      </div>

      {fixed.length > 0 && (
        <>
          <h2 className="section">Arreglados · {fixed.length}</h2>
          <div className="list">{fixed.map(row)}</div>
        </>
      )}
    </>
  );
}

function FaultForm({ initial, submitLabel, onSubmit, onCancel }: {
  initial?: Texts; submitLabel: string; onSubmit: (t: Texts) => Promise<boolean>; onCancel?: () => void;
}) {
  const [text, setText] = useState(initial?.text ?? "");
  const [why, setWhy] = useState(initial?.why ?? "");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    const ok = await onSubmit({ text: text.trim(), why: why.trim() || null });
    setBusy(false);
    if (ok && !initial) {
      setText("");
      setWhy("");
    }
  };

  return (
    <form onSubmit={submit}>
      <label className="field">
        <span>¿Qué ha fallado?</span>
        <input value={text} onChange={(e) => setText(e.target.value)} required autoFocus={!!initial} autoComplete="off" />
      </label>
      <label className="field">
        <span>¿Por qué?</span>
        <textarea value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Si aún no lo sabes, puedes ponerlo después" />
      </label>
      <div className="fault-btns">
        {onCancel && <button type="button" className="btn sec" onClick={onCancel}>Cancelar</button>}
        <button className="btn" disabled={busy}>{submitLabel}</button>
      </div>
    </form>
  );
}

/** El porqué se lee sin tocar nada; al tocar la fila salen "Editar" y "Borrar". */
function FaultRow({ fault, onToggle, onSave, onDelete }: {
  fault: Fault; onToggle: () => void; onSave: (t: Texts) => Promise<boolean>; onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <div className="task fault-edit">
        <FaultForm initial={fault} submitLabel="Guardar" onCancel={() => setEditing(false)}
          onSubmit={async (t) => {
            const ok = await onSave(t);
            if (ok) {
              setEditing(false);
              setOpen(false);
            }
            return ok;
          }} />
      </div>
    );
  }
  return (
    <div className={`task ${fault.fixed ? "done" : ""}`}>
      <div className="lrow">
        <span className="lead">
          <Check on={fault.fixed} label={`${fault.fixed ? "Volver a poner por arreglar" : "Marcar como arreglado"}: ${fault.text}`} onClick={onToggle} />
        </span>
        <Thumb kind={artFor(fault.text, "grelez", "fault")} area="grelez" />
        <button type="button" className="task-open" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="grow">
            <span className="title">{fault.text}</span>
            <span className="sub fault-why">{fault.why ? `Por qué: ${fault.why}` : "Falta el porqué"}</span>
            <span className="sub">{shortDate(fault.created_at)}</span>
          </span>
          <Icon name="down" className="chevron" />
        </button>
      </div>
      {open && (
        <div className="task-actions">
          <button type="button" className="link" onClick={() => setEditing(true)}>{fault.why ? "Editar" : "Añadir el porqué"}</button>
          <DeleteButton name={fault.text} label="Borrar" onDelete={onDelete} />
        </div>
      )}
    </div>
  );
}
