import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { requireClaude } from "@/lib/server";
import type { PhotoItem } from "@/lib/food";

const client = new Anthropic();

const Plate = z.object({
  items: z.array(z.object({ name: z.string(), grams: z.number(), kcal_100g: z.number(), protein_100g: z.number() })),
  note: z.string(),
});

/** Estima los alimentos y las calorías de una foto. Body: { image: JPEG en base64 }. La foto no se guarda. */
export async function POST(req: Request) {
  const auth = await requireClaude(req);
  if (auth instanceof Response) return auth;
  const { image } = await req.json().catch(() => ({}));
  if (typeof image !== "string" || !image) return Response.json({ error: "Falta la foto" }, { status: 400 });

  try {
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-6",
      max_tokens: 16000,
      output_config: { effort: "medium", format: betaZodOutputFormat(Plate) },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system:
        `Eres nutricionista. Mira la foto de lo que va a comer ${auth.profile.name} y estima cada alimento por separado, en español. ` +
        "name: nombre corto y corriente. grams: peso de lo que se ve en el plato, ya cocinado, usando el plato y los " +
        "cubiertos como escala. kcal_100g y protein_100g: valores medios por 100 g de ese alimento tal como está " +
        "cocinado. Cuenta también el aceite y las salsas si se notan. note: una frase breve con lo que más dudas te " +
        "deja, o vacía si no hay dudas. Si en la foto no hay comida, items vacío y dilo en note.",
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
            { type: "text", text: "¿Qué hay en el plato y cuánto pesa cada cosa?" },
          ],
        },
      ],
    });
    if (response.stop_reason === "end_turn" && response.parsed_output) {
      const items: PhotoItem[] = response.parsed_output.items.filter((i) => i.grams > 0 && i.kcal_100g >= 0 && i.protein_100g >= 0);
      return Response.json({ items, note: response.parsed_output.note });
    }
  } catch (e) {
    console.error("food-photo", e);
  }
  return Response.json({ error: "Claude no ha podido leer la foto. Prueba con otra o añade los alimentos a mano." }, { status: 502 });
}
