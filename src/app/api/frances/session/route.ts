import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { requireUser } from "@/lib/server";

const client = new Anthropic();

const Content = z.object({
  level: z.string(),
  articles: z.array(
    z.object({ title: z.string(), source: z.string(), url: z.string().nullable(), text: z.string(), questions: z.array(z.string()) }),
  ),
  theory: z.object({ title: z.string(), body: z.string(), examples: z.array(z.string()) }),
  exercises: z.array(z.object({ prompt: z.string(), options: z.array(z.string()), answer: z.number(), explanation: z.string() })),
  vocab: z.array(z.object({ word: z.string(), translation: z.string(), example: z.string() })),
  writing: z.object({ task: z.string(), type: z.enum(["synthese", "essai", "libre"]), words: z.number() }),
});

/**
 * Sesión diaria de francés (DALF C1, examen en enero de 2027) con noticias reales del día.
 * Body: { date }. Usa los errores recientes de sus redacciones para elegir la teoría.
 */
export async function POST(req: Request) {
  const auth = await requireUser(req);
  if (auth instanceof Response) return auth;
  const { date } = await req.json();

  const { data: recent } = await auth.db
    .from("fr_writings")
    .select("correction")
    .order("created_at", { ascending: false })
    .limit(5);
  const pastErrors = (recent ?? []).flatMap((r) => r.correction?.errors ?? []).slice(0, 20);

  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    output_config: { effort: "medium", format: betaZodOutputFormat(Content) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 4 }],
    system:
      "Eres el profesor de francés de Pedro, hispanohablante que prepara el DALF C1 (enero de 2027). " +
      "Prepara su sesión diaria de 1 hora. Busca 2 noticias de HOY en medios franceses (Le Monde, France Info, Libération, Les Échos, RFI…) " +
      "sobre economía, empresa, sociedad o cultura; resume cada una en francés de nivel C1 (180-250 palabras, con tus palabras, sin copiar) " +
      "con la fuente y la URL, y 3 preguntas de comprensión. Teoría: un punto de gramática o de argumentación útil para el C1, " +
      "priorizando los errores recientes de Pedro si los hay (explicación en español, ejemplos en francés). " +
      "5 ejercicios de opción múltiple sobre esa teoría (answer = índice de la opción correcta). " +
      "8 palabras o expresiones C1 sacadas de las noticias, con traducción al español y ejemplo. " +
      "Producción escrita: alterna síntesis de documentos y ensayo argumentado del DALF; indica palabras.",
    messages: [{ role: "user", content: JSON.stringify({ fecha: date, errores_recientes: pastErrors }) }],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    return Response.json({ error: "No se pudo preparar la sesión ahora mismo" }, { status: 502 });
  }
  return Response.json({ content: response.parsed_output });
}
