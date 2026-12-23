"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import Check from "@/components/Check";
import Icon from "@/components/Icon";
import Tabs from "@/components/Tabs";
import Top from "@/components/Top";
import Thumb, { Empty } from "@/components/art/Thumb";
import { artFor } from "@/lib/illustrate";
import { api, today, type Client, type Idea } from "@/lib/supabase";
import { cloudEnabled, getStore } from "@/lib/store";
import { useTasks } from "@/lib/useTasks";

type Tab = "tareas" | "ideas" | "clientes";

export default function Page() {
  return (
    <Suspense fallback={<main><Top title="Grelez" scene="grelez" /><p className="empty">Cargando…</p></main>}>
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
      <Tabs label="Apartados de Grelez" options={[["tareas", "Tareas"], ["ideas", "Ideas"], ["clientes", "Clientes"]]} value={tab} onChange={setTab} />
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
  const [failed, setFailed] = useState(false);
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
      setFailed(false);
      reload();
    } catch (e) {
      setPlan((e as Error).message);
      setFailed(true);
    }
    setBusy(false);
  };

  return (
    <>
      <form className="add" onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Nueva tarea para hoy" aria-label="Nueva tarea para hoy" enterKeyHint="done" />
        <button className="btn square" aria-label="Añadir"><Icon name="plus" /></button>
      </form>

      {plan && <p className="note" role="status">{!failed && <b>Claude: </b>}{plan}</p>}
      <button className="btn sec block" onClick={prioritize} disabled={busy || !pending.length}>
        {busy ? "Claude está pensando…" : "Priorizar mi día con Claude"}
      </button>

      <h2 className="section">Por hacer</h2>
      <div className="list">
        {loading ? (
          <p className="empty">Cargando…</p>
        ) : pending.length === 0 ? (
          <Empty kind="coffee" area="grelez">Nada pendiente. Buen trabajo.</Empty>
        ) : (
          pending.map((t) => (
            <div key={t.id} className="row">
              <Check on={false} label={`Tachar: ${t.title}`} onClick={() => toggle(t)} />
              <Thumb kind={artFor(t.title, "grelez")} area="grelez" />
              <div className="grow">
                <div className="title">{t.title}</div>
                {t.priority_reason && <div className="sub">{t.priority_reason}</div>}
                {t.priority && <span className="tag">Prioridad {t.priority}</span>}
                {t.due_date && t.due_date < today() && <span className="tag late">atrasada</span>}
              </div>
              <button className="iconbtn" onClick={() => remove(t)} aria-label={`Borrar: ${t.title}`}><Icon name="x" /></button>
            </div>
          ))
        )}
      </div>

      {done.length > 0 && (
        <>
          <h2 className="section">Hechas hoy · {done.length}</h2>
          <div className="list">
            {done.map((t) => (
              <div key={t.id} className="row done">
                <Check on label={`Desmarcar: ${t.title}`} onClick={() => toggle(t)} />
                <Thumb kind={artFor(t.title, "grelez")} area="grelez" />
                <div className="grow title">{t.title}</div>
                <button className="iconbtn" onClick={() => remove(t)} aria-label={`Borrar: ${t.title}`}><Icon name="x" /></button>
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
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Apunta una idea…" aria-label="Nueva idea" enterKeyHint="done" />
        <button className="btn square" aria-label="Guardar"><Icon name="plus" /></button>
      </form>
      <div className="list">
        {ideas.length === 0 ? (
          <Empty kind="idea" area="grelez">Aún no hay ideas.</Empty>
        ) : (
          ideas.map((i) => (
            <div key={i.id} className="row">
              <Thumb kind={artFor(i.text, "grelez", "idea")} area="grelez" />
              <div className="grow">
                <div className="title">{i.text}</div>
                <div className="sub">{new Date(i.created_at).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}</div>
                <button className="link" onClick={() => toTask(i)}>Pasar a tarea</button>
              </div>
              <button className="iconbtn" onClick={() => remove(i.id)} aria-label={`Borrar: ${i.text}`}><Icon name="x" /></button>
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
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente, empresa, nota…" aria-label="Buscar cliente" type="search" />
        <Link href="/grelez/cliente" className="btn square" aria-label="Nuevo cliente"><Icon name="plus" /></Link>
      </div>
      <div className="list">
        {shown.length === 0 ? (
          <Empty kind="person" area="grelez">{clients.length ? "Sin resultados." : "Añade tu primer cliente con el botón de añadir."}</Empty>
        ) : (
          shown.map((c) => (
            <Link key={c.id} href={`/grelez/cliente?id=${c.id}`} className="row">
              <Thumb kind={artFor(c.activity ?? "", "grelez", "person")} area="grelez" />
              <span className="grow">
                <span className="title">{c.name}</span>
                <span className="sub">{[c.company, c.activity].filter(Boolean).join(" · ") || c.email}</span>
              </span>
              <Icon name="next" className="chevron" />
            </Link>
          ))
        )}
      </div>
    </>
  );
}
