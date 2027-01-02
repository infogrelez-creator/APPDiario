import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { aboutBusiness, requireClaude } from "@/lib/server";

const client = new Anthropic();

const Draft = z.object({ name: z.string(), use_when: z.string(), instructions: z.string() });

/** Redacta una skill a partir de una idea dictada o escrita. Body: { idea, current?: instrucciones que ya había } */
export async function POST(req: Request) {
  const auth = await requireClaude(req);
  if (auth instanceof Response) return auth;
  const { idea, current } = await req.json().catch(() => ({}));
  if (typeof idea !== "string" || !idea.trim()) return Response.json({ error: "Falta la idea" }, { status: 400 });

  try {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-6",
      max_tokens: 16000,
      output_config: { effort: "medium", format: betaZodOutputFormat(Draft) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system:
        `Conviertes ideas de ${auth.profile.name} para su empresa, ${aboutBusiness(auth.profile)}, en skills: instrucciones reutilizables que Claude seguirá ` +
        "cada vez que haga falta. La idea puede venir de un dictado, con palabras mal reconocidas y sin puntuación: " +
        "quédate con lo que quiere decir. Escribe en español. name: nombre corto y claro, de dos a cinco palabras. " +
        "use_when: una o dos frases que digan qué hace la skill y en qué situaciones o con qué frases debe usarse. " +
        "instructions: en Markdown y sin cabecera YAML: qué datos necesita, los pasos concretos, cómo debe ser el " +
        "resultado y qué comprobar antes de darlo por bueno. No inventes precios, nombres ni normas de la empresa: si " +
        "falta un dato, la skill debe pedirlo. Sé breve; cada línea tiene que cambiar lo que hará Claude.",
      messages: [
        {
          role: "user",
          content: `<idea>\n${idea}\n</idea>` +
            (typeof current === "string" && current.trim() ? `\n\nYa había esta versión. Conserva lo que siga valiendo:\n<version>\n${current}\n</version>` : ""),
        },
      ],
    });
    if (response.stop_reason === "end_turn" && response.parsed_output?.instructions.trim()) return Response.json(response.parsed_output);
  } catch (e) {
    console.error("grelez/skill", e);
  }
  return Response.json({ error: "Claude no ha podido redactar la skill. Tu idea sigue guardada: vuelve a intentarlo." }, { status: 502 });
}
