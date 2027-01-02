import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { requireClaude } from "@/lib/server";
import { PROFILE, addDays, weekDays, type WeekPlan } from "@/lib/gym";

const client = new Anthropic();

const Plan = z.object({
  summary: z.string(),
  days: z.array(
    z.object({
      date: z.string(),
      type: z.enum(["fuerza", "carrera", "rocodromo", "descanso"]),
      title: z.string(),
      time: z.string().nullable(),
      minutes: z.number(),
      note: z.string(),
      exercises: z.array(
        z.object({ name: z.string(), sets: z.number(), reps: z.string(), kg: z.number().nullable(), tip: z.string() }),
      ),
    }),
  ),
});

/**
 * Claude como entrenador personal: plan de la semana a partir de la semana anterior y la agenda.
 * Body: { week_start, busy: [{date, start, end, title}] }
 */
export async function POST(req: Request) {
  const auth = await requireClaude(req);
  if (auth instanceof Response) return auth;
  const { week_start, busy = [] } = await req.json();

  const { data: last } = await auth.db
    .from("gym_workouts")
    .select("date,type,title,exercises,run,climbs,feeling,notes")
    .gte("date", addDays(week_start, -14))
    .lt("date", week_start)
    .order("date");
  const { data: prev } = await auth.db.from("gym_plans").select("plan").eq("week_start", addDays(week_start, -7)).maybeSingle();

  const pedro = auth.profile.business === "grelez";
  const about = auth.profile.gym_about || (pedro ? PROFILE
    : "No ha contado su nivel ni su material: propón ejercicios con el peso corporal, para alguien que empieza, y dilo en el summary.");
  const sessions = pedro ? "4 sesiones de fuerza" : "las sesiones de fuerza que pida su perfil o, si no lo dice, 3";

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "medium", format: betaZodOutputFormat(Plan) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system:
      `Eres el entrenador personal de ${auth.profile.name}. Prepara su plan de entrenamiento para la semana indicada, en español. ` +
      `Perfil: ${about} ` +
      `Reglas: ${sessions} (unos 45-60 min) usando SOLO su material; progresión prudente según cómo le fue la ` +
      "semana anterior (cargas, repeticiones, sensaciones, sesiones saltadas); colócalas en huecos libres de su agenda " +
      "(evita solapes, prefiere mañana temprano); el resto de días descanso, con carrera suave o rocódromo opcional como nota. " +
      "Devuelve exactamente 7 días, uno por fecha. kg null en ejercicios con peso corporal. tip: consejo técnico breve. " +
      "summary: 2-3 frases, cercanas, sobre el foco de la semana y qué cambia respecto a la anterior.",
    messages: [
      {
        role: "user",
        content: JSON.stringify({
          semana: weekDays(week_start),
          agenda_ocupada: busy,
          plan_semana_anterior: prev?.plan ?? null,
          registro_ultimas_2_semanas: last ?? [],
        }),
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    return Response.json({ error: "Claude no ha podido preparar el plan ahora mismo" }, { status: 502 });
  }
  const plan: WeekPlan = { week_start, source: "claude", ...response.parsed_output };
  return Response.json({ plan });
}
