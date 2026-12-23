"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import Top from "@/components/Top";
import Thumb, { Empty } from "@/components/art/Thumb";
import { artFor } from "@/lib/illustrate";
import { api, today, type Client, type Idea } from "@/lib/supabase";
import { cloudEnabled, getStore } from "@/lib/store";
import { useTasks } from "@/lib/useTasks";

type Tab = "tareas" | "ideas" | "clientes";

export default function Page() {
  return (
    <Suspense>
      <Grelez />
    </Suspense>
  );
}

function Grelez() {
  const initial = (useSearchParams().get("tab") as Tab) || "tareas";
  const [tab, setTab] = useState<Tab>(initial);
  return (
    <main>
      <Top title="Grelez" scene="grelez" />
      <div className="tabs">
        {(["tareas", "ideas", "clientes"] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      {tab === "tareas" && <Tareas />}
      {tab === "ideas" && <Ideas />}
      {tab === "clientes" && <Clientes />}
    </main>
  );
}

function Tareas() {
  const { tasks, loading, add, toggle, remove, reload } = useTasks();
  const [text, setText] = useState("");
  const [plan, setPlan] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const mine = tasks.filter((t) => t.area === "grelez" && !t.parent_id);
  const pending = mine.filter((t) => !t.done);
  const done = mine.filter((t) => t.done);

  // Al abrir, trae las tareas de hoy creadas directamente en Notion.
  useEffect(() => {
    if (!cloudEnabled) return;
    api<{ imported: number }>(`/api/notion?date=${today()}`).then((r) => { if (r.imported) reload(); }).catch(() => {});
  }, [reload]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    add(text.trim());
    setText("");
  };

  const prioritize = async () => {
    setBusy(true);
    try {
      const r = await api<{ summary: string }>("/api/prioritize", { date: today() });
      setPlan(r.summary);
      reload();
    } catch (e) {
      setPlan((e as Error).message);
    }
    setBusy(false);
  };

  return (
    <>
      <form className="add" onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Nueva tarea para hoy" enterKeyHint="done" />
        <button className="btn" aria-label="Añadir">+</button>
      </form>

      {plan && <div className="ai"><b>Claude:</b> {plan}</div>}
      <button className="btn ghost" style={{ width: "100%", marginBottom: 14 }} onClick={prioritize} disabled={busy || !pending.length}>
        {busy ? "Claude está pensando…" : "✦ Priorizar mi día con Claude"}
      </button>

      <div className="list">
        {loading ? (
          <div className="empty">Cargando…</div>
        ) : pending.length === 0 ? (
          <Empty kind="coffee" area="grelez">Nada pendiente. Buen trabajo.</Empty>
        ) : (
          pending.map((t) => (
            <div key={t.id} className="row">
              <button className="check" onClick={() => toggle(t)} aria-label="Tachar" />
              <Thumb kind={artFor(t.title, "grelez")} area="grelez" />
              <div className="grow">
                <div className="title">{t.title}</div>
                {t.priority_reason && <div className="sub">{t.priority_reason}</div>}
              </div>
              {t.priority && <span className="rank">#{t.priority}</span>}
              {t.due_date && t.due_date < today() && <span className="rank" style={{ background: "#f6e3da", color: "#b4532a" }}>atrasada</span>}
              <button className="del" onClick={() => remove(t)} aria-label="Borrar">×</button>
            </div>
          ))
        )}
      </div>

      {done.length > 0 && (
        <>
          <div className="section">Hechas hoy · {done.length}</div>
          <div className="list">
            {done.map((t) => (
              <div key={t.id} className="row done">
                <button className="check on" onClick={() => toggle(t)} aria-label="Desmarcar">✓</button>
                <Thumb kind={artFor(t.title, "grelez")} area="grelez" />
                <div className="grow title">{t.title}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function Ideas() {
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [text, setText] = useState("");

  useEffect(() => {
    getStore().then((s) => s.ideas()).then(setIdeas);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const idea = await (await getStore()).addIdea(text.trim());
    setIdeas((i) => [idea, ...i]);
    setText("");
  };

  const remove = async (id: string) => {
    setIdeas((i) => i.filter((x) => x.id !== id));
    await (await getStore()).deleteIdea(id);
  };

  const toTask = async (idea: Idea) => {
    await (await getStore()).addTask({ title: idea.text, area: "grelez", due_date: today() });
    remove(idea.id);
  };

  return (
    <>
      <form className="add" onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Apunta una idea…" enterKeyHint="done" />
        <button className="btn" aria-label="Guardar">+</button>
      </form>
      <div className="list">
        {ideas.length === 0 ? (
          <Empty kind="idea" area="grelez">Aún no hay ideas.</Empty>
        ) : (
          ideas.map((i) => (
            <div key={i.id} className="row">
              <Thumb kind={artFor(i.text, "grelez", "idea")} area="grelez" />
              <div className="grow">
                <div>{i.text}</div>
                <div className="sub">{new Date(i.created_at).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</div>
              </div>
              <button className="rank" onClick={() => toTask(i)}>→ tarea</button>
              <button className="del" onClick={() => remove(i.id)} aria-label="Borrar">×</button>
            </div>
          ))
        )}
      </div>
    </>
  );
}

function Clientes() {
  const [clients, setClients] = useState<Client[]>([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    getStore().then((s) => s.clients()).then(setClients);
  }, []);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return clients;
    return clients.filter((c) =>
      [c.name, c.company, c.activity, c.email, c.phone, c.met_where, c.notes].some((v) => v?.toLowerCase().includes(s)),
    );
  }, [clients, q]);

  return (
    <>
      <div className="add">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente, empresa, nota…" type="search" />
        <Link href="/grelez/cliente" className="btn" style={{ display: "grid", placeItems: "center" }}>+</Link>
      </div>
      <div className="list">
        {shown.length === 0 ? (
          <Empty kind="person" area="grelez">{clients.length ? "Sin resultados." : "Añade tu primer cliente con +"}</Empty>
        ) : (
          shown.map((c) => (
            <Link key={c.id} href={`/grelez/cliente?id=${c.id}`} className="row">
              <Thumb kind={artFor(c.activity ?? "", "grelez", "person")} area="grelez" />
              <div className="grow">
                <div className="title">{c.name}</div>
                <div className="sub">{[c.company, c.activity].filter(Boolean).join(" · ") || c.email}</div>
              </div>
              <span className="muted">›</span>
            </Link>
          ))
        )}
      </div>
    </>
  );
}
