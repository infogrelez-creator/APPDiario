"use client";
import { useState } from "react";
import Check from "@/components/Check";
import DeleteButton from "@/components/DeleteButton";
import Icon from "@/components/Icon";
import Thumb, { Empty } from "@/components/art/Thumb";
import { brandStore, type NewOrder, type Order } from "@/lib/brand-store";
import { money, parseAmount } from "@/lib/finance";
import { today } from "@/lib/supabase";
import { useSaved } from "./useSaved";

const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });

/** Pedidos: para quién, qué lleva y para cuándo. Los que corren más prisa van primero. */
export default function Pedidos() {
  const { items, error, run } = useSaved(brandStore.orders);
  const [saved, setSaved] = useState(0);
  const open = items?.filter((o) => !o.delivered) ?? [];
  const done = items?.filter((o) => o.delivered).reverse() ?? [];
  const due = open.reduce((n, o) => n + (o.cents ?? 0), 0);
  const row = (o: Order) => (
    <Pedido key={o.id} order={o} onToggle={() => run(() => brandStore.updateOrder(o.id, { delivered: !o.delivered }))} onDelete={() => run(() => brandStore.deleteOrder(o.id))} />
  );
  return (
    <>
      {/* Formulario nuevo tras cada pedido: vaciarlo a mano dejaría los campos marcados en rojo. */}
      <div className="card"><Nuevo key={saved} onSubmit={async (o) => { if (await run(() => brandStore.addOrder(o))) setSaved(saved + 1); }} /></div>
      <div role="alert">{error && <p className="error-msg fault-error">{error}</p>}</div>
      <h2 className="section">Por entregar{open.length > 0 && ` · ${open.length}`}</h2>
      {due > 0 && <p className="hint">Suman {money(due)}.</p>}
      <div className="list">
        {items === null ? !error && <p className="empty">Cargando…</p>
          : open.length === 0 ? <Empty kind="parcel" area="grelez">{done.length ? "Todo entregado." : "Aún no hay pedidos."}</Empty>
          : open.map(row)}
      </div>
      {done.length > 0 && <><h2 className="section">Entregados · {done.length}</h2><div className="list">{done.map(row)}</div></>}
    </>
  );
}

function Nuevo({ onSubmit }: { onSubmit: (o: NewOrder) => Promise<void> }) {
  const [customer, setCustomer] = useState("");
  const [items, setItems] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const cents = parseAmount(amount);
  const bad = amount.trim() !== "" && cents === null;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer.trim() || !items.trim() || bad || busy) return;
    setBusy(true);
    await onSubmit({ customer: customer.trim(), items: items.trim(), cents, due_date: date || null });
    setBusy(false);
  };
  return (
    <form onSubmit={submit}>
      <label className="field"><span>¿Para quién es?</span><input value={customer} onChange={(e) => setCustomer(e.target.value)} required autoComplete="off" /></label>
      <label className="field"><span>¿Qué lleva?</span><input value={items} onChange={(e) => setItems(e.target.value)} required autoComplete="off" placeholder="2 vestidos de lino, talla M" /></label>
      <div className="two">
        <label className="field"><span>Importe (€)</span><input value={amount} inputMode="decimal" onChange={(e) => setAmount(e.target.value)} /></label>
        <label className="field"><span>Para cuándo</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      </div>
      {bad && <p className="small error-msg" role="alert">Escribe el importe así: 49,90</p>}
      <button className="btn block" disabled={busy || bad}>Apuntar pedido</button>
    </form>
  );
}

function Pedido({ order: o, onToggle, onDelete }: { order: Order; onToggle: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const late = !o.delivered && o.due_date !== null && o.due_date < today();
  return (
    <div className={`task ${o.delivered ? "done" : ""}`}>
      <div className="lrow">
        <span className="lead"><Check on={o.delivered} label={`${o.delivered ? "Volver a poner por entregar" : "Marcar como entregado"}: pedido de ${o.customer}`} onClick={onToggle} /></span>
        <Thumb kind="parcel" area="grelez" />
        <button type="button" className="task-open" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="grow">
            <span className="title">{o.customer}</span>
            <span className="sub">{o.items}</span>
            <span className="sub">{[o.cents !== null && money(o.cents), o.due_date && `para el ${day(o.due_date)}`].filter(Boolean).join(" · ")}{late && <> <span className="tag late">atrasado</span></>}</span>
          </span>
          <Icon name="down" className="chevron" />
        </button>
      </div>
      {open && <div className="task-actions"><DeleteButton name={`el pedido de ${o.customer}`} label="Borrar" onDelete={onDelete} /></div>}
    </div>
  );
}
