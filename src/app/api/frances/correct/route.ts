import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { requireClaude } from "@/lib/server";

const client = new Anthropic();

const Correction = z.object({
  corrected: z.string(),
  errors: z.array(z.object({ original: z.string(), fix: z.string(), why: z.string() })),
  strengths: z.string(),
  score: z.number(),
  advice: z.string(),
});

/** Corrige una producción escrita con los criterios del DALF C1. Body: { task, text } */
export async function POST(req: Request) {
  const auth = await requireClaude(req);
  if (auth instanceof Response) return auth;
  const { task, text } = await req.json();
  if (!text?.trim()) return Response.json({ error: "El texto está vacío" }, { status: 400 });

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "high", format: betaZodOutputFormat(Correction) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system:
      `Eres examinador del DALF C1 y profesor de ${auth.profile.name} (hispanohablante). Corrige su texto con honestidad. ` +
      "corrected: el texto corregido completo en francés. errors: cada error (gramática, léxico, registro, conectores, " +
      "calcos del español) con la frase original, la corrección y por qué (en español, breve). strengths: lo que hace bien. " +
      "score: nota estimada sobre 25 con los criterios oficiales (respeto de la consigna, coherencia, argumentación, " +
      "léxico, morfosintaxis). advice: 2-3 consejos concretos para la próxima vez, en español.",
    messages: [{ role: "user", content: `Consigne : ${task}\n\nTexte :\n${text}` }],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    return Response.json({ error: "No se pudo corregir ahora mismo" }, { status: 502 });
  }
  return Response.json({ correction: response.parsed_output });
}
