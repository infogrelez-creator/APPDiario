// Crea una cuenta con un código de invitación. No manda correos: la cuenta queda lista para entrar.
// Se publica sin verificación de JWT, porque quien la llama aún no tiene sesión: la llave es el código.

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });

/** Llama a Supabase con permisos de administrador. */
async function call(path: string, body?: unknown) {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const res = await fetch(Deno.env.get("SUPABASE_URL")! + path, {
    method: body ? "POST" : "GET",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { ok: res.ok, data: await res.json().catch(() => null) as unknown };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  const body = await req.json().catch(() => ({}));
  const text = (k: string) => (typeof body[k] === "string" ? body[k].trim() : "");
  const email = text("email"), name = text("name"), code = text("code").toUpperCase();
  const password = typeof body.password === "string" ? body.password : "";
  if (!name || name.length > 40) return reply(400, { error: "Falta el nombre" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(400, { error: "Revisa el email" });
  if (password.length < 8) return reply(400, { error: "La contraseña necesita al menos 8 caracteres" });

  const { data, ok } = await call(`/rest/v1/invites?select=code&used_at=is.null&code=eq.${encodeURIComponent(code)}`);
  if (!ok) return reply(500, { error: "No se ha podido comprobar el código. Vuelve a intentarlo." });
  if (!code || !(data as unknown[]).length) return reply(403, { error: "Ese código no vale o ya se ha usado" });

  // El perfil y el gasto del código los hace accept_invite() en la misma transacción.
  const made = await call("/auth/v1/admin/users", { email, password, email_confirm: true, user_metadata: { code, name } });
  if (made.ok) return reply(200, { ok: true });
  const why = (made.data as { error_code?: string } | null)?.error_code;
  if (why === "email_exists") return reply(409, { error: "Ya hay una cuenta con ese email. Entra con tu contraseña." });
  if (why === "weak_password") return reply(400, { error: "Elige una contraseña más difícil" });
  return reply(500, { error: "No se ha podido crear la cuenta. Vuelve a intentarlo." });
});
