"use client";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import Scene from "@/components/art/Scene";
import { api, supabase } from "@/lib/supabase";
import { cloudEnabled } from "@/lib/store";

const SCOPES = [
  "https://www.googleapis.com/auth/calendar",
  "https://www.googleapis.com/auth/gmail.readonly",
].join(" ");

export default function AuthGate({ children }: { children: React.ReactNode }) {
  // Modo local (sin conexiones todavía): no hace falta iniciar sesión.
  if (!cloudEnabled) return <>{children}</>;
  return <CloudAuth>{children}</CloudAuth>;
}

function CloudAuth({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      // Google solo entrega el refresh token al iniciar sesión: lo guardamos en el servidor.
      if (event === "SIGNED_IN" && s?.provider_refresh_token) {
        api("/api/google/token", { refresh_token: s.provider_refresh_token }).catch(() => {});
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (session === undefined) return <p className="empty">Cargando…</p>;
  if (!session) {
    return (
      <main className="login">
        <Scene name="calendario" day={new Date().getDate()} />
        <h1>Día a Día</h1>
        <p className="muted">Grelez · Calendario · Personal · Gym · Francés</p>
        <button
          className="btn block"
          onClick={() =>
            supabase.auth.signInWithOAuth({
              provider: "google",
              options: {
                redirectTo: window.location.origin,
                scopes: SCOPES,
                queryParams: { access_type: "offline", prompt: "consent" },
              },
            })
          }
        >
          Entrar con Google
        </button>
      </main>
    );
  }
  return <>{children}</>;
}
