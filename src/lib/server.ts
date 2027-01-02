import "server-only";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;

/** Cliente con permisos de administrador (solo servidor). */
export const admin = () => createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

export type ServerProfile = { name: string; business: "grelez" | "nuiblanche"; gym_about: string };

/** La empresa de cada uno, para que Claude sepa de qué habla. */
export const aboutBusiness = (p: ServerProfile) =>
  p.business === "nuiblanche" ? "Nuiblanche, una marca que hace ropa" : "Grelez";

/** Como requireUser, para lo que usa Claude: avisa si aún no está conectado. */
export async function requireClaude(req: Request) {
  const auth = await requireUser(req);
  if (auth instanceof Response || process.env.ANTHROPIC_API_KEY) return auth;
  return Response.json({ error: "Claude todavía no está conectado a la app" }, { status: 503 });
}

/** Comprueba el token del usuario y devuelve un cliente que respeta RLS. */
export async function requireUser(req: Request): Promise<{ user: User; db: SupabaseClient; profile: ServerProfile } | Response> {
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return Response.json({ error: "No has iniciado sesión" }, { status: 401 });
  const db = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: "Sesión caducada" }, { status: 401 });
  // Sin perfil no hay invitación: no puede usar Claude ni lo demás.
  const { data: profile } = await db.from("profiles").select("name,business,gym_about").maybeSingle();
  if (!profile) return Response.json({ error: "Esta cuenta no tiene invitación" }, { status: 403 });
  return { user: data.user, db, profile: profile as ServerProfile };
}

/** Access token de Google a partir del refresh token guardado. */
export async function googleAccessToken(userId: string): Promise<string | null> {
  const { data } = await admin().from("google_tokens").select("refresh_token").eq("user_id", userId).maybeSingle();
  if (!data) return null;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: data.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) return null;
  return (await res.json()).access_token as string;
}
