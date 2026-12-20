import { admin, requireUser } from "@/lib/server";

// Guarda el refresh token de Google tras iniciar sesión (para Calendar y Gmail).
export async function POST(req: Request) {
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const { refresh_token } = await req.json();
  if (!refresh_token) return Response.json({ error: "Falta el token" }, { status: 400 });
  const { error } = await admin()
    .from("google_tokens")
    .upsert({ user_id: auth.user.id, refresh_token, updated_at: new Date().toISOString() });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
