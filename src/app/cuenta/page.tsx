"use client";
import { useState } from "react";
import { Mark } from "@/components/Check";
import Top from "@/components/Top";
import { ALL_SECTIONS, hasAccounts, sectionName, useProfile, useSaveProfile, type Section } from "@/lib/profile";
import { supabase } from "@/lib/supabase";

export default function Cuenta() {
  const profile = useProfile();
  const save = useSaveProfile();
  const [name, setName] = useState(profile.name);
  const [about, setAbout] = useState(profile.gym_about);
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const run = async (action: () => Promise<unknown>, done: string) => {
    try {
      await action();
      setError("");
      setMsg(done);
    } catch {
      setMsg("");
      setError("No se ha podido guardar. Vuelve a intentarlo.");
    }
  };
  const toggle = (s: Section) => run(() => save({
    sections: ALL_SECTIONS.filter((x) => (x === s ? !profile.sections.includes(s) : profile.sections.includes(x))),
  }), "");
  const mates = profile.mates.map((m) => m.name).join(" y ");

  if (!hasAccounts) return <main><Top title="Tu cuenta" scene="personal" /><p className="note">La app todavía guarda todo solo en este móvil, sin cuentas.</p></main>;
  return (
    <main>
      <Top title="Tu cuenta" scene="personal" />
      <div role="status">{msg && <p className="note">{msg}</p>}</div>
      <div role="alert">{error && <p className="note error-msg">{error}</p>}</div>

      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) run(() => save({ name: name.trim(), gym_about: about.trim() }), "Guardado."); }}>
        <label className="field"><span>Tu nombre</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required /></label>
        <label className="field">
          <span>Para tu entrenador: tu nivel, el material que tienes y qué buscas</span>
          <textarea value={about} onChange={(e) => setAbout(e.target.value)} maxLength={1000} placeholder="Entreno 3 días, tengo mancuernas de 5 kg y quiero ganar fuerza" />
        </label>
        <button className="btn block" disabled={!name.trim() || (name.trim() === profile.name && about.trim() === profile.gym_about)}>Guardar</button>
      </form>

      <h2 className="section">Qué ves en la portada</h2>
      <div className="list">
        {ALL_SECTIONS.map((s) => (
          <button key={s} type="button" className="row" aria-pressed={profile.sections.includes(s)} onClick={() => toggle(s)}>
            <Mark on={profile.sections.includes(s)} />
            <span className="title">{sectionName(s, profile.business)}</span>
          </button>
        ))}
      </div>

      <h2 className="section">Qué compartes</h2>
      <p className="note">
        {mates ? <>Con {mates} compartes la lista de la compra, y cada uno ve los entrenamientos del otro. </> : <>Cuando la otra persona de tu casa cree su cuenta, compartiréis la lista de la compra y veréis los entrenamientos del otro. </>}
        Tu empresa, tus tareas, tu calendario, tus finanzas y tus comidas solo los ves tú.
      </p>

      <h2 className="section">Cambiar la contraseña</h2>
      <form className="add" onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const { error } = await supabase.auth.updateUser({ password });
          if (error) throw error;
          setPassword("");
        }, "Contraseña cambiada.");
      }}>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required autoComplete="new-password" placeholder="Nueva, de 8 o más" aria-label="Contraseña nueva, de 8 caracteres o más" />
        <button className="btn sec">Cambiar</button>
      </form>
      <button className="link below" onClick={() => supabase.auth.signOut({ scope: "local" })}>Salir de la cuenta</button>
    </main>
  );
}
