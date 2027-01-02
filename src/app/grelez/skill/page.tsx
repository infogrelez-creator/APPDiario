"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import DeleteButton from "@/components/DeleteButton";
import Top from "@/components/Top";
import { useAutosave } from "@/app/calendario/useAutosave";
import { skillStore, type SkillPatch } from "@/lib/skill-store";
import { BUSINESS_NAME, useProfile } from "@/lib/profile";
import { messageForClaude, parseSkillMd, type Skill, type SkillDraft } from "@/lib/skills";
import { cloudEnabled } from "@/lib/store";
import { api } from "@/lib/supabase";
import IdeaField from "../IdeaField";

const BACK = "/grelez?tab=skills";

export default function Page() {
  return (
    <Suspense fallback={<main><p className="empty">Cargando…</p></main>}>
      <Loader />
    </Suspense>
  );
}

function Loader() {
  const id = useSearchParams().get("id");
  const [skill, setSkill] = useState<Skill | null | undefined>(undefined);
  useEffect(() => {
    (id ? skillStore.get(id) : Promise.resolve(null)).then(setSkill).catch(() => setSkill(null));
  }, [id]);

  if (skill) return <SkillCard key={skill.id} skill={skill} />;
  return (
    <main>
      <Top title="Skill" back={BACK} scene="grelez" />
      <p className="empty">{skill === null ? "No se ha encontrado esta skill." : "Cargando…"}</p>
    </main>
  );
}

function SkillCard({ skill }: { skill: Skill }) {
  const business = BUSINESS_NAME[useProfile().business];
  const router = useRouter();
  const [form, setForm] = useState({ name: skill.name, use_when: skill.use_when, instructions: skill.instructions, idea: skill.idea });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const written = !!form.instructions.trim();

  // Se guarda solo. El autoguardado trabaja con texto, así que la ficha viaja en JSON.
  const { change, flush } = useAutosave((json) => {
    skillStore.update(skill.id, JSON.parse(json) as SkillPatch).catch(() => setError("No se ha podido guardar. Vuelve a intentarlo."));
  });
  const edit = (patch: SkillPatch) => {
    const next = { ...form, ...patch };
    setForm(next);
    setCopied(false);
    setError("");
    change(JSON.stringify({ ...next, name: next.name.trim() || "Skill sin nombre" }));
  };
  // Si se pega el SKILL.md entero que da Claude, se reparte en sus campos.
  const setInstructions = (text: string) => {
    const parsed = parseSkillMd(text);
    edit(parsed ? { instructions: parsed.instructions, use_when: parsed.use_when || form.use_when, name: parsed.name || form.name } : { instructions: text });
  };

  const write = async () => {
    setBusy(true);
    setError("");
    try {
      edit(await api<SkillDraft>("/api/grelez/skill", { idea: form.idea, current: written ? form.instructions : "" }));
      flush();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(messageForClaude(form, business));
      setCopied(true);
      setError("");
    } catch {
      setError("No se ha podido copiar. Vuelve a intentarlo.");
    }
  };
  const remove = async () => {
    try {
      await skillStore.remove(skill.id);
      router.replace(BACK);
    } catch {
      setError("No se ha podido borrar. Vuelve a intentarlo.");
    }
  };

  const useCloud = cloudEnabled && !written;
  return (
    <main>
      <Top title={form.name.trim() || "Skill sin nombre"} back={BACK} scene="grelez" stack />

      <section className="card skill-send">
        <h2>{written ? "Usarla en Claude" : "Redactarla con Claude"}</h2>
        <p role="status">
          {copied ? "Copiado. Ahora abre Claude y pégalo en un chat nuevo."
            : written ? "Copia la skill y pégala en Claude para que la guarde en tu cuenta."
            : cloudEnabled ? "Claude convierte tu idea en instrucciones claras, y luego las puedes retocar."
            : "Copia tu idea y pégala en Claude. Cuando te dé la skill, pégala abajo, en Instrucciones."}
        </p>
        {useCloud ? (
          <button type="button" className="btn block" onClick={write} disabled={busy || !form.idea.trim()}>{busy ? "Claude está redactando…" : "Redactar con Claude"}</button>
        ) : copied ? (
          <>
            <a className="btn block" href="https://claude.ai/new" target="_blank" rel="noreferrer">Abrir Claude</a>
            <button type="button" className="btn sec block" onClick={copy}>Copiar otra vez</button>
          </>
        ) : (
          <>
            <button type="button" className="btn block" onClick={copy} disabled={!written && !form.idea.trim()}>{written ? "Copiar skill" : "Copiar para Claude"}</button>
            {cloudEnabled && <button type="button" className="btn sec block" onClick={write} disabled={busy}>{busy ? "Claude está redactando…" : "Rehacer con Claude"}</button>}
          </>
        )}
      </section>
      <div role="alert">{error && <p className="error-msg">{error}</p>}</div>

      <label className="field"><span>Nombre</span><input value={form.name} onChange={(e) => edit({ name: e.target.value })} disabled={busy} /></label>
      <label className="field"><span>Cuándo usarla</span><textarea value={form.use_when} onChange={(e) => edit({ use_when: e.target.value })} disabled={busy} placeholder="Cuando un cliente pida precio" /></label>
      <label className="field"><span>Instrucciones</span><textarea className="skill-text" value={form.instructions} onChange={(e) => setInstructions(e.target.value)} disabled={busy} placeholder="Pega aquí la skill que te dé Claude, o escríbela tú" /></label>

      <h2 className="section">Tu idea</h2>
      <div className="card"><IdeaField label="Como la contaste. Puedes añadir más" value={form.idea} onChange={(idea) => edit({ idea })} /></div>

      <div className="below"><DeleteButton name={form.name} label="Borrar skill" onDelete={remove} /></div>
    </main>
  );
}
