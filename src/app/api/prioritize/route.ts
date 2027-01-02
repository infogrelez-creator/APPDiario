import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { aboutBusiness, requireClaude } from "@/lib/server";

const client = new Anthropic();

const Plan = z.object({
  summary: z.string(),
  order: z.array(z.object({ id: z.string(), reason: z.string() })),
});

// Claude ordena las tareas pendientes de hoy y explica por qué.
export async function POST(req: Request) {
  const auth = await requireClaude(req);
  if (auth instanceof Response) return auth;
  const { date, events = [] } = await req.json();

  const { data: tasks, error } = await auth.db
    .from("tasks")
    .select("id,title,area")
    .eq("done", false)
    .is("parent_id", null)
    .lte("due_date", date);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!tasks?.length) return Response.json({ summary: "No tienes tareas pendientes para hoy.", order: [] });

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    output_config: { effort: "low", format: betaZodOutputFormat(Plan) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system:
      `Eres el asistente personal de ${auth.profile.name}. Su empresa es ${aboutBusiness(auth.profile)}, y es su prioridad (en las tareas, area "grelez" quiere decir "de su empresa"). ` +
      "Ordena sus tareas pendientes de hoy de la más a la menos prioritaria, teniendo en cuenta su agenda. " +
      "Da un motivo breve (máx. 12 palabras) por tarea y un resumen de 1-2 frases con consejo práctico. Responde en español.",
    messages: [
      {
        role: "user",
        content: JSON.stringify({ fecha: date, agenda_de_hoy: events, tareas: tasks }),
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    return Response.json({ error: "Claude no ha podido priorizar ahora mismo" }, { status: 502 });
  }
  const plan = response.parsed_output;
  const valid = new Set(tasks.map((t) => t.id));
  await Promise.all(
    plan.order
      .filter((o) => valid.has(o.id))
      .map((o, i) => auth.db.from("tasks").update({ priority: i + 1, priority_reason: o.reason }).eq("id", o.id)),
  );
  return Response.json(plan);
}
