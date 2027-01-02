import { requireUser } from "@/lib/server";

// Sincroniza una tarea de Grelez con la base de datos de tareas de Notion.
// Variables: NOTION_TOKEN, NOTION_TASKS_DB y, opcionalmente, los nombres de propiedades.
const TITLE = process.env.NOTION_TITLE_PROP ?? "Name";
const DONE = process.env.NOTION_DONE_PROP ?? "Done";
const DATE = process.env.NOTION_DATE_PROP ?? "Date";

async function notion(path: string, method: string, body?: unknown) {
  const res = await fetch(`https://api.notion.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
      "Notion-Version": "2022-06-28",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message ?? "Error de Notion");
  return json;
}

export async function POST(req: Request) {
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  if (!process.env.NOTION_TOKEN || !process.env.NOTION_TASKS_DB || auth.profile.business !== "grelez") {
    return Response.json({ skipped: true, reason: "Notion no configurado" });
  }
  const { taskId } = await req.json();
  const { data: task } = await auth.db.from("tasks").select("*").eq("id", taskId).single();
  if (!task) return Response.json({ error: "Tarea no encontrada" }, { status: 404 });

  const properties = {
    [TITLE]: { title: [{ text: { content: task.title } }] },
    [DONE]: { checkbox: task.done },
    ...(task.due_date ? { [DATE]: { date: { start: task.due_date } } } : {}),
  };
  try {
    if (task.notion_page_id) {
      await notion(`pages/${task.notion_page_id}`, "PATCH", { properties });
    } else {
      const page = await notion("pages", "POST", { parent: { database_id: process.env.NOTION_TASKS_DB }, properties });
      await auth.db.from("tasks").update({ notion_page_id: page.id }).eq("id", task.id);
    }
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}

// Trae a la app las tareas de hoy creadas directamente en Notion.
export async function GET(req: Request) {
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  if (!process.env.NOTION_TOKEN || !process.env.NOTION_TASKS_DB || auth.profile.business !== "grelez") return Response.json({ imported: 0 });
  const date = new URL(req.url).searchParams.get("date")!;
  try {
    const result = await notion(`databases/${process.env.NOTION_TASKS_DB}/query`, "POST", {
      filter: { property: DATE, date: { equals: date } },
    });
    const { data: known } = await auth.db.from("tasks").select("notion_page_id").not("notion_page_id", "is", null);
    const knownIds = new Set((known ?? []).map((k) => k.notion_page_id));
    type Page = { id: string; properties: Record<string, { title?: { plain_text: string }[]; checkbox?: boolean }> };
    const fresh = (result.results as Page[])
      .filter((p) => !knownIds.has(p.id))
      .map((p) => ({
        title: (p.properties[TITLE]?.title ?? []).map((t) => t.plain_text).join("") || "(sin título)",
        done: Boolean(p.properties[DONE]?.checkbox),
        area: "grelez",
        due_date: date,
        notion_page_id: p.id,
      }));
    if (fresh.length) await auth.db.from("tasks").insert(fresh);
    return Response.json({ imported: fresh.length });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 502 });
  }
}
