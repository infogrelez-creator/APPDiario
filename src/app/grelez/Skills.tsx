"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";
import Thumb, { Empty } from "@/components/art/Thumb";
import { skillStore } from "@/lib/skill-store";
import type { Skill } from "@/lib/skills";
import IdeaField from "./IdeaField";

// Lo que se está contando se guarda al momento: una llamada a mitad del dictado no lo borra.
const DRAFT = "diaadia:skill-borrador";

export default function Skills() {
  const router = useRouter();
  const [skills, setSkills] = useState<Skill[] | null>(null);
  const [idea, setIdea] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem(DRAFT) ?? ""));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    skillStore.list().then(setSkills).catch(() => setError("No se han podido cargar las skills. Vuelve a intentarlo."));
  }, []);

  const change = (text: string) => {
    setIdea(text);
    localStorage.setItem(DRAFT, text);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea.trim() || busy) return;
    setBusy(true);
    try {
      const skill = await skillStore.add(idea.trim());
      localStorage.removeItem(DRAFT);
      // Next conserva la pantalla al salir de ella: hay que dejarla lista para la siguiente idea.
      setIdea("");
      setError("");
      router.push(`/grelez/skill?id=${skill.id}`);
    } catch {
      setError("No se ha podido guardar. Vuelve a intentarlo.");
    }
    setBusy(false);
  };

  return (
    <>
      <form className="card" onSubmit={submit}>
        <IdeaField label="¿Qué quieres que haga la skill?" value={idea} onChange={change}
          placeholder="Cuando un cliente me pida precio, que prepare el presupuesto con…">
          {(listening) => <button className="btn" disabled={busy || listening || !idea.trim()}>Crear skill</button>}
        </IdeaField>
      </form>
      <div role="alert">{error && <p className="error-msg">{error}</p>}</div>

      <h2 className="section">Mis skills{!!skills?.length && ` · ${skills.length}`}</h2>
      <div className="list">
        {skills === null ? (
          !error && <p className="empty">Cargando…</p>
        ) : skills.length === 0 ? (
          <Empty kind="skill" area="grelez">Aún no hay skills. Cuenta arriba la primera, hablando o escribiendo.</Empty>
        ) : (
          skills.map((s) => (
            <Link key={s.id} href={`/grelez/skill?id=${s.id}`} className="row">
              <Thumb kind="skill" area="grelez" />
              <span className="grow">
                <span className="title">{s.name}</span>
                <span className="sub">{s.instructions.trim() ? s.use_when : "Falta redactarla"}</span>
              </span>
              <Icon name="next" className="chevron" />
            </Link>
          ))
        )}
      </div>
    </>
  );
}
