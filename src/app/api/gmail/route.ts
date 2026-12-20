import { googleAccessToken, requireUser } from "@/lib/server";

// Últimos correos de Gmail intercambiados con una dirección (ficha de cliente).
export async function GET(req: Request) {
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const email = new URL(req.url).searchParams.get("email");
  if (!email) return Response.json({ messages: [] });
  const token = await googleAccessToken(auth.user.id);
  if (!token) return Response.json({ error: "Conecta Google de nuevo (cierra sesión y vuelve a entrar)" }, { status: 400 });

  const headers = { Authorization: `Bearer ${token}` };
  const q = encodeURIComponent(`from:${email} OR to:${email}`);
  const list = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${q}&maxResults=10`, { headers });
  if (!list.ok) return Response.json({ error: "No se pudo leer Gmail" }, { status: 502 });
  const ids: { id: string }[] = (await list.json()).messages ?? [];

  const messages = await Promise.all(
    ids.map(async ({ id }) => {
      const r = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date`,
        { headers },
      );
      const m = await r.json();
      const h = (name: string) =>
        (m.payload?.headers ?? []).find((x: { name: string }) => x.name === name)?.value ?? "";
      return { id, subject: h("Subject"), from: h("From"), date: h("Date"), snippet: m.snippet ?? "" };
    }),
  );
  return Response.json({ messages });
}
