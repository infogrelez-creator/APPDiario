"use client";
import { useState } from "react";
import DeleteButton from "@/components/DeleteButton";
import Icon from "@/components/Icon";
import Thumb, { Empty } from "@/components/art/Thumb";
import { SIZES, STAGES, STAGE_LABEL, brandStore, type Garment } from "@/lib/brand-store";
import { money, parseAmount } from "@/lib/finance";
import { useSaved } from "./useSaved";

const units = (g: Garment) => Object.values(g.stock).reduce<number>((n, x) => n + (x ?? 0), 0);

/** Cada prenda, desde la idea hasta la venta, con sus tallas, su precio y lo que cuesta hacerla. */
export default function Prendas() {
  const { items, error, run } = useSaved(brandStore.garments);
  const [name, setName] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (await run(async () => setOpen((await brandStore.addGarment(name.trim())).id))) setName("");
  };

  return (
    <>
      <form className="add" onSubmit={add}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Vestido de lino azul" aria-label="Nombre de la prenda nueva" enterKeyHint="done" />
        <button className="btn square" aria-label="Añadir prenda"><Icon name="plus" /></button>
      </form>
      <div role="alert">{error && <p className="error-msg">{error}</p>}</div>
      {items === null ? !error && <p className="empty">Cargando…</p>
        : items.length === 0 ? <div className="list"><Empty kind="shirt" area="grelez">Añade tu primera prenda, aunque aún sea una idea.</Empty></div>
        : STAGES.map((stage) => ({ stage, list: items.filter((g) => g.stage === stage) })).filter((x) => x.list.length).map(({ stage, list }) => (
          <section key={stage}>
            <h2 className="section">{STAGE_LABEL[stage]} · {list.length}</h2>
            <div className="list">
              {list.map((g) => (
                <div key={g.id} className="event">
                  <button type="button" className="row" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? null : g.id)}>
                    <Thumb kind="shirt" area="grelez" />
                    <span className="grow">
                      <span className="title">{g.name}</span>
                      <span className="sub">{[g.price_cents !== null && money(g.price_cents), units(g) > 0 ? `${units(g)} en stock` : stage === "venta" && "Sin stock"].filter(Boolean).join(" · ") || "Sin precio todavía"}</span>
                    </span>
                    <Icon name="down" className="chevron" />
                  </button>
                  {open === g.id && (
                    <Ficha garment={g} onSave={(patch) => run(() => brandStore.updateGarment(g.id, patch))} onDelete={() => run(() => brandStore.deleteGarment(g.id))} />
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
    </>
  );
}

const euros = (cents: number | null) => (cents === null ? "" : (cents / 100).toFixed(2).replace(".", ","));

function Ficha({ garment: g, onSave, onDelete }: { garment: Garment; onSave: (p: Partial<Garment>) => Promise<boolean>; onDelete: () => void }) {
  const [name, setName] = useState(g.name);
  const [price, setPrice] = useState(euros(g.price_cents));
  const [cost, setCost] = useState(euros(g.cost_cents));
  const [notes, setNotes] = useState(g.notes ?? "");
  const [stock, setStock] = useState<Record<string, string>>(Object.fromEntries(SIZES.map((s) => [s, g.stock[s] ? String(g.stock[s]) : ""])));
  const [saved, setSaved] = useState(true);

  const p = parseAmount(price), c = parseAmount(cost);
  const bad = (price.trim() && p === null) || (cost.trim() && c === null);
  const edit = <T,>(set: (v: T) => void) => (v: T) => { set(v); setSaved(false); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || bad) return;
    const count = Object.fromEntries(SIZES.map((s) => [s, Number(stock[s])] as const).filter(([, n]) => n > 0));
    if (await onSave({ name: name.trim(), price_cents: p, cost_cents: c, notes: notes.trim() || null, stock: count })) setSaved(true);
  };

  return (
    <form className="garment-edit" onSubmit={save}>
      <p className="small muted" id={`fase-${g.id}`}>En qué fase está</p>
      <div className="chips" role="group" aria-labelledby={`fase-${g.id}`}>
        {STAGES.map((s) => <button key={s} type="button" className="chip" aria-pressed={g.stage === s} onClick={() => onSave({ stage: s })}>{STAGE_LABEL[s]}</button>)}
      </div>
      <label className="field"><span>Nombre</span><input value={name} onChange={(e) => edit(setName)(e.target.value)} required /></label>
      <p className="small muted">Unidades que tienes de cada talla</p>
      <div className="stock">
        {SIZES.map((s) => (
          <label key={s} className="field"><span>{s}</span>
            <input value={stock[s]} inputMode="numeric" placeholder="0" onChange={(e) => edit(setStock)({ ...stock, [s]: e.target.value.replace(/\D/g, "").slice(0, 5) })} />
          </label>
        ))}
      </div>
      <div className="two">
        <label className="field"><span>Precio de venta (€)</span><input value={price} inputMode="decimal" onChange={(e) => edit(setPrice)(e.target.value)} /></label>
        <label className="field"><span>Coste de hacerla (€)</span><input value={cost} inputMode="decimal" onChange={(e) => edit(setCost)(e.target.value)} /></label>
      </div>
      {bad ? <p className="small error-msg" role="alert">Escribe el importe así: 49,90</p>
        : p !== null && c !== null && <p className="small">{p >= c ? `Ganas ${money(p - c)} por prenda.` : `Pierdes ${money(c - p)} por prenda.`}</p>}
      <label className="field"><span>Notas</span><textarea value={notes} onChange={(e) => edit(setNotes)(e.target.value)} placeholder="Tela, proveedor, arreglos del patrón…" /></label>
      <div className="section-row" style={{ margin: 0 }}>
        <button className="btn" disabled={saved || !name.trim() || !!bad}>{saved ? "Guardado" : "Guardar"}</button>
        <DeleteButton name={g.name} label="Borrar" onDelete={onDelete} />
      </div>
    </form>
  );
}
