"use client";
import { useCallback, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import Scene from "@/components/art/Scene";
import { importLocal, pendingLocal } from "@/lib/import-local";
import { ProfileContext, loadProfile, setCurrentProfile, type Profile } from "@/lib/profile";
import { cloudEnabled } from "@/lib/store";
import { supabase } from "@/lib/supabase";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  // Modo local (sin conexiones todavía): no hace falta iniciar sesión.
  if (!cloudEnabled) return <>{children}</>;
  return <CloudAuth>{children}</CloudAuth>;
}

function CloudAuth({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <p className="empty">Cargando…</p>;
  if (!session) return <Login />;
  // La clave vacía todo lo cargado al cambiar de cuenta.
  return <WithProfile key={session.user.id} userId={session.user.id}>{children}</WithProfile>;
}

function WithProfile({ userId, children }: { userId: string; children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined);
  const [failed, setFailed] = useState(false);
  const [local, setLocal] = useState(0);

  const load = useCallback(() => {
    loadProfile().then((p) => {
      if (p) setCurrentProfile(p);
      setLocal(p && !sessionStorage.getItem("diaadia:subir-luego") ? pendingLocal() : 0);
      setFailed(false);
      setProfile(p);
    }).catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const save = async (patch: Partial<Pick<Profile, "name" | "sections" | "gym_about">>) => {
    const { error } = await supabase.from("profiles").update(patch).eq("user_id", userId);
    if (error) throw new Error(error.message);
    const next = { ...profile!, ...patch };
    setCurrentProfile(next);
    setProfile(next);
  };

  if (failed) return <Notice text="No se ha podido cargar tu cuenta. Mira si tienes conexión." action="Volver a intentarlo" onAction={load} />;
  if (profile === undefined) return <p className="empty">Cargando…</p>;
  if (profile === null) return <Notice text="Esta cuenta no tiene invitación." action="Salir" onAction={() => supabase.auth.signOut({ scope: "local" })} />;
  if (local > 0) return <Import count={local} profile={profile} onDone={() => setLocal(0)} />;
  return <ProfileContext value={{ profile, save }}>{children}</ProfileContext>;
}

function Notice({ text, action, onAction }: { text: string; action: string; onAction: () => void }) {
  return (
    <main className="login">
      <p role="alert">{text}</p>
      <button className="btn block" onClick={onAction}>{action}</button>
    </main>
  );
}

/** Primera vez con cuenta en un móvil que ya tenía datos. Se pregunta, porque el móvil puede ser de otra persona. */
function Import({ count, profile, onDone }: { count: number; profile: Profile; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await importLocal(profile.user_id!);
      onDone();
    } catch (e) {
      console.error(e);
      setFailed(true);
      setBusy(false);
    }
  };
  return (
    <main className="login">
      <Scene name="personal" />
      <h1>Hola, {profile.name}</h1>
      <p>En este móvil hay {count === 1 ? "una cosa guardada" : `${count} cosas guardadas`} de antes de tener cuenta. Si son tuyas, pásalas a tu cuenta para no perderlas.</p>
      <div role="alert">{failed && <p className="error-msg">No se ha podido pasar todo. Nada se ha perdido: vuelve a intentarlo.</p>}</div>
      <button className="btn block" onClick={run} disabled={busy}>{busy ? "Pasando tus datos…" : "Pasarlas a mi cuenta"}</button>
      <button className="link center" disabled={busy} onClick={() => { sessionStorage.setItem("diaadia:subir-luego", "1"); onDone(); }}>Ahora no</button>
    </main>
  );
}

function Login() {
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError("");
    try {
      if (creating) {
        const { error } = await supabase.functions.invoke("alta", { body: data });
        if (error) {
          const body = await (error.context as Response | undefined)?.json?.().catch(() => null);
          throw new Error(body?.error ?? "No se ha podido crear la cuenta. Mira si tienes conexión.");
        }
      }
      const { error } = await supabase.auth.signInWithPassword({ email: data.email.trim(), password: data.password });
      if (error) throw new Error(error.code === "invalid_credentials" ? "El email o la contraseña no son correctos." : "No se ha podido entrar. Vuelve a intentarlo.");
    } catch (x) {
      setError((x as Error).message);
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <Scene name="calendario" day={new Date().getDate()} />
      <h1>Trabajo</h1>
      <form onSubmit={submit}>
        {creating && (
          <>
            <label className="field"><span>Código de invitación</span><input name="code" required autoComplete="off" autoCapitalize="characters" /></label>
            <label className="field"><span>Tu nombre</span><input name="name" required maxLength={40} autoComplete="given-name" /></label>
          </>
        )}
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="username" /></label>
        <label className="field">
          <span>Contraseña{creating && " (8 caracteres o más)"}</span>
          <input name="password" type="password" required minLength={creating ? 8 : undefined} autoComplete={creating ? "new-password" : "current-password"} />
        </label>
        <div role="alert">{error && <p className="error-msg">{error}</p>}</div>
        <button className="btn block" disabled={busy}>{busy ? "Un momento…" : creating ? "Crear cuenta" : "Entrar"}</button>
      </form>
      <button className="link center" onClick={() => { setCreating(!creating); setError(""); }}>
        {creating ? "Ya tengo cuenta" : "Tengo un código de invitación"}
      </button>
    </main>
  );
}
