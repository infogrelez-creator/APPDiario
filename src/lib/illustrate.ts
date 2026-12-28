/** Elige la ilustración de cada tarea, evento o ejercicio a partir de su título. */
import type { Task } from "./supabase";

export type ArtKind =
  // Trabajo
  | "phone" | "mail" | "invoice" | "meeting" | "parcel" | "card" | "laptop" | "megaphone" | "shirt" | "idea" | "person" | "fault"
  | "skill"
  // Personal
  | "cart" | "gift" | "tooth" | "health" | "meal" | "coffee" | "washing" | "key" | "train" | "plane" | "car" | "book"
  | "ticket" | "scissors" | "pet" | "papers" | "friends" | "mountain" | "plant" | "bed" | "water" | "star" | "clock"
  // Gym
  | "pullup" | "dips" | "press" | "row" | "curl" | "squat" | "deadlift" | "lunge" | "plank" | "raise" | "bridge"
  | "legraise" | "pushup" | "floorpress" | "jump" | "run" | "climb" | "stopwatch" | "dumbbell"
  // Comida (Menú de Gym)
  | "egg" | "fish" | "meat" | "milk" | "bowl" | "bread" | "fruit" | "salad"
  // Francés
  | "news" | "grammar" | "vocab" | "writing" | "cafe";

type Rule = [RegExp, ArtKind];

// El orden importa: gana la primera regla que encaje. El texto llega en minúsculas y sin acentos.
const GYM: Rule[] = [
  [/\bamrap|crono|\btabata/, "stopwatch"],
  [/(rodillas|piernas) colgad|colgado/, "legraise"],
  [/dominada|torso a\b/, "pullup"],
  [/\bfondos/, "dips"],
  [/hip thrust|puente|gluteo/, "bridge"],
  [/peso muerto|pierna b\b/, "deadlift"],
  [/zancada/, "lunge"],
  [/con salto|burpee|crossfit|jumping/, "jump"],
  [/sentadilla|pistol|\bpiernas?\b/, "squat"],
  [/press de (suelo|banca)|press banca/, "floorpress"],
  [/flexion|pecho/, "pushup"],
  [/lateral|hombro/, "raise"],
  [/\bpress\b/, "press"],
  [/\bremo\b|torso b\b|espalda/, "row"],
  [/\bcurl|biceps/, "curl"],
  [/plancha|hollow|abdominal|\bcore\b/, "plank"],
  [/carrera|\bcorrer|running|\btrote/, "run"],
  [/rocodromo|\bescala(r|da)\b|boulder|bulder/, "climb"],
  [/descanso|paseo|movilidad|estira/, "mountain"],
];

const FRENCH: Rule[] = [
  [/noticia|\bleer|lectura|articulo/, "news"],
  [/gramatica|ejercicio/, "grammar"],
  [/vocabulario|palabra/, "vocab"],
  [/escri|redaccion|sintesis|ensayo|essai|synthese/, "writing"],
  [/teoria|libro|dalf|examen/, "book"],
];

// El verbo con el que empieza el título manda sobre lo que venga después.
const START: Rule[] = [
  [/^(llamar|llama|telefonear)\b/, "phone"],
  [/^(cafe\b|desayun)/, "coffee"],
  [/^(escribir a\b|correo\b|e?-?mail)/, "mail"],
];

const GENERAL: Rule[] = [
  // Antes que "enviar": enviar una factura no es un paquete.
  [/factura|presupuesto/, "invoice"],
  [/paquete|\benvi(o|os|ar)\b|\bpedidos?\b|almacen|\bstock|inventario|entrega|devolucion/, "parcel"],
  [/\bregalo|cumple(anos)?\b|navidad|\breyes\b/, "gift"],
  [/dentista|\bmuela|\bdientes?\b/, "tooth"],
  [/\bmedic|doctor|hospital|farmacia|medicina|\bfisio|analisis|vacuna|psicolog/, "health"],
  [/peluquer|cortar(me)? el pelo|\bbarber/, "scissors"],
  [/\bllama|telefon|\bwhatsapp/, "phone"],
  [/\be-?mails?\b|\bcorreos?\b|newsletter|\bresponder|\bcontestar/, "mail"],
  [/\bcine\b|pelicula|concierto|teatro|museo|entradas|fiesta|partido/, "ticket"],
  [/reunion|\breunir|\bmeeting|videollamada|entrevista|\bcita con|visita/, "meeting"],
  [/contab|\brenta\b|hacienda|\biva\b|impuesto|gestor/, "invoice"],
  [/\bpaga|\bcobr|\bbanco|transferencia|tarjeta|dinero|\bahorr/, "card"],
  [/instagram|tiktok|linkedin|\bredes\b|marketing|campana|anuncio|publica|promo/, "megaphone"],
  [/\btelas?\b|\bropa\b|camiseta|prenda|coleccion|vestido|patron(es)?\b|costura/, "shirt"],
  [/clientes?\b|proveedor/, "person"],
  [/\bweb\b|disen|\bapp\b|ordenador|informe|presentacion|programar|catalogo|\bseo\b/, "laptop"],
  [/\bidea/, "idea"],
  [/\btren\b|\btranvia|estacion|\bbus\b|autobus|\bmetro\b/, "train"],
  [/\bviaj|vuelo|avion|aeropuerto|vacaciones|maleta/, "plane"],
  [/\bbilletes?\b/, "ticket"],
  [/\bcafe\b|desayun|merienda/, "coffee"],
  [/\bcenar?\b|\bcomida|\bcomer\b|almuerzo|almorzar|restaurante|cocina|receta/, "meal"],
  [/lavadora|\blavar|limpi|colada|planchar|ordenar|fregar|basura/, "washing"],
  [/\bcompra|\bsuper(mercado)?\b|mercado|tienda/, "cart"],
  [/\bcoche|gasolina|\btaller|\bitv\b|aparca/, "car"],
  [/\bpiso\b|alquiler|\bcasa\b|\bllaves?\b|mudanza/, "key"],
  [/tramite|papeles|documento|prefect|pasaporte|\bdni\b|contrato|seguro\b|firmar/, "papers"],
  [/\bperr[oa]|\bgat[oa]\b|veterinari/, "pet"],
  [/amig|familia|\bmama\b|\bpapa\b|\bpadres\b|herman|abuel|\bquedar\b/, "friends"],
  [/planta|jardin|\bregar|flores/, "plant"],
  [/dormir|siesta|acostar|descansar/, "bed"],
  [/beber agua|\bagua\b|nadar|piscina/, "water"],
  [/montana|senderis|pase(o|ar)|caminar|\bandar\b|\besqui|excursion|naturaleza/, "mountain"],
  [/\bleer|lectura|\blibro|estudiar|\bcurso/, "book"],
  [/frances|\bdalf/, "cafe"],
  [/\bgym\b|gimnasio|entren|\bpesas\b|\bdeporte/, "dumbbell"],
  [/\bescribir|\bdiario\b|\bcarta\b/, "writing"],
];

const FALLBACK: Record<Task["area"], ArtKind> = {
  grelez: "laptop", calendario: "star", personal: "star", gym: "dumbbell", frances: "cafe",
};

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const find = (rules: Rule[], text: string) => rules.find(([re]) => re.test(text))?.[1];

export function artFor(title: string, area?: Task["area"] | null, fallback?: ArtKind): ArtKind {
  const text = plain(title).trim();
  if (area === "gym") return find(GYM, text) ?? fallback ?? FALLBACK.gym;
  if (area === "frances") return find(FRENCH, text) ?? fallback ?? FALLBACK.frances;
  // Fuera de Gym solo se buscan los deportes inequívocos ("fondos" o "remo" pueden ser otra cosa),
  // y en Grelez ninguno: "escalar" ahí habla del negocio.
  const sport = area !== "grelez" && /\bcorrer|running|rocodromo|\bescala(r|da)\b|dominada|sentadilla|flexiones/.test(text) ? find(GYM, text) : undefined;
  return find(START, text) ?? sport ?? find(GENERAL, text) ?? fallback ?? (area ? FALLBACK[area] : "clock");
}
