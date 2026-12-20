import { googleAccessToken, requireUser } from "@/lib/server";

const BASE = "https://www.googleapis.com/calendar/v3/calendars/primary/events";

type GEvent = {
  id: string;
  summary?: string;
  start: { date?: string; dateTime?: string };
  end: { date?: string; dateTime?: string };
  extendedProperties?: { private?: { area?: string } };
};

const hhmm = (iso?: string) => (iso ? iso.slice(11, 16) : null);

function toEvent(g: GEvent) {
  return {
    id: g.id,
    title: g.summary ?? "(sin título)",
    date: (g.start.dateTime ?? g.start.date ?? "").slice(0, 10),
    start: hhmm(g.start.dateTime),
    end: hhmm(g.end.dateTime),
    area: g.extendedProperties?.private?.area ?? null,
  };
}

async function token(req: Request) {
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const t = await googleAccessToken(auth.user.id);
  if (!t) return Response.json({ error: "Conecta Google de nuevo (cierra sesión y vuelve a entrar)" }, { status: 400 });
  return t;
}

// Eventos de un día del calendario principal.
export async function GET(req: Request) {
  const t = await token(req);
  if (t instanceof Response) return t;
  const url = new URL(req.url);
  const date = url.searchParams.get("date")!;
  const tz = url.searchParams.get("tz") ?? "Europe/Paris";
  // Margen de ±1 día para cubrir cualquier zona horaria; luego filtramos por fecha local.
  const from = new Date(`${date}T00:00:00Z`);
  const params = new URLSearchParams({
    timeMin: new Date(from.getTime() - 864e5).toISOString(),
    timeMax: new Date(from.getTime() + 2 * 864e5).toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    timeZone: tz,
  });
  const res = await fetch(`${BASE}?${params}`, { headers: { Authorization: `Bearer ${t}` } });
  if (!res.ok) return Response.json({ error: "No se pudo leer Google Calendar" }, { status: 502 });
  const items: GEvent[] = (await res.json()).items ?? [];
  return Response.json({ events: items.map(toEvent).filter((e) => e.date === date) });
}

// Crear o borrar eventos.
export async function POST(req: Request) {
  const t = await token(req);
  if (t instanceof Response) return t;
  const body = await req.json();
  const headers = { Authorization: `Bearer ${t}`, "Content-Type": "application/json" };

  if (body.action === "delete") {
    await fetch(`${BASE}/${encodeURIComponent(body.id)}`, { method: "DELETE", headers });
    return Response.json({ ok: true });
  }

  const e = body.event as { title: string; date: string; start: string | null; end: string | null; area: string | null };
  const tz = body.tz ?? "Europe/Paris";
  const next = new Date(new Date(`${e.date}T00:00:00Z`).getTime() + 864e5).toISOString().slice(0, 10);
  const g = {
    summary: e.title,
    start: e.start ? { dateTime: `${e.date}T${e.start}:00`, timeZone: tz } : { date: e.date },
    end: e.start ? { dateTime: `${e.date}T${e.end ?? e.start}:00`, timeZone: tz } : { date: next },
    ...(e.area ? { extendedProperties: { private: { area: e.area } } } : {}),
  };
  const res = await fetch(BASE, { method: "POST", headers, body: JSON.stringify(g) });
  if (!res.ok) return Response.json({ error: "No se pudo crear el evento" }, { status: 502 });
  return Response.json({ event: toEvent(await res.json()) });
}
