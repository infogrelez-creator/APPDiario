/** Skills de la empresa: una idea contada que acaba en unas instrucciones reutilizables para Claude. */
export type Skill = {
  id: string;
  name: string;
  /** Cuándo usarla; vacío mientras no esté redactada. */
  use_when: string;
  instructions: string;
  /** La idea tal como se contó, dictada o escrita. */
  idea: string;
  created_at: string;
  updated_at: string;
};
export type SkillDraft = Pick<Skill, "name" | "use_when" | "instructions">;

const capital = (s: string) => s.replace(/^\p{L}/u, (c) => c.toUpperCase());

/** Nombre provisional: el principio de la idea, sin cortar palabras. */
export function nameFromIdea(idea: string) {
  const text = capital(idea.trim().replace(/\s+/g, " "));
  if (text.length <= 48) return text;
  return `${text.slice(0, 48).replace(/\s+\S*$/, "")}…`;
}

/** Nombre como lo pide Claude: minúsculas, números y guiones, 64 caracteres como mucho y sin sus marcas. */
export function slug(name: string) {
  const s = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/claude|anthropic/g, "").replace(/[^a-z0-9]+/g, "-").slice(0, 64).replace(/^-+|-+$/g, "");
  return s || "mi-skill";
}

/** La skill en el formato de Claude (SKILL.md). */
export function toSkillMd(s: SkillDraft) {
  const description = s.use_when.replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 1024);
  return `---\nname: ${slug(s.name)}\ndescription: ${JSON.stringify(description)}\n---\n\n${s.instructions.trim()}\n`;
}

/** Lee un SKILL.md pegado. Devuelve null si el texto no lo es. */
export function parseSkillMd(text: string): SkillDraft | null {
  const m = text.replace(/\r\n/g, "\n").match(/^\s*(?:```\w*\n)?---\n([\s\S]*?)\n---(?:\n([\s\S]*))?$/);
  if (!m) return null;
  const field = (key: string) => {
    const raw = m[1].match(new RegExp(`^${key}:[ \\t]*(.*(?:\\n[ \\t]+.*)*)`, "m"))?.[1] ?? "";
    const flat = raw.replace(/^[>|][-+]?\s*\n/, "").replace(/\s+/g, " ").trim();
    const quoted = flat.match(/^(["'])([\s\S]*)\1$/);
    if (!quoted) return flat;
    return quoted[1] === '"' ? quoted[2].replace(/\\(["\\])/g, "$1") : quoted[2].replace(/''/g, "'");
  };
  const name = capital(field("name").replace(/-/g, " "));
  let body = (m[2] ?? "").trim();
  if (/^\s*```/.test(text)) body = body.replace(/\n?```$/, "").trim();
  return { name, use_when: field("description"), instructions: body };
}

/** Lo que se pega en Claude: pide la skill a partir de la idea o, si ya está redactada, la entrega tal cual. */
export function messageForClaude(s: SkillDraft & Pick<Skill, "idea">, business: string) {
  if (s.instructions.trim()) return `Guarda esta skill en mi cuenta tal como está:\n\n${toSkillMd(s)}`;
  return [
    `Crea una skill para mi empresa, ${business}, a partir de esta idea. La he dictado o escrito deprisa: si algo importante no queda claro, pregúntamelo antes de redactarla.`,
    `Idea:\n${s.idea.trim()}`,
    "Escríbela en español, con pasos concretos y sin inventarte datos de la empresa. Al terminar, enséñame también el SKILL.md completo en un bloque de código, para copiarlo en mi app.",
  ].join("\n\n");
}
