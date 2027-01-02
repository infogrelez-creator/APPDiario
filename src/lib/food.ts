/** Tipos y tabla de alimentos del Menú de Gym (compartido por cliente y servidor). */
import type { ArtKind } from "./illustrate";

export const MEALS = ["desayuno", "comida", "merienda", "cena"] as const;
export type Meal = (typeof MEALS)[number];
export const MEAL_LABEL: Record<Meal, string> = { desayuno: "Desayuno", comida: "Comida", merienda: "Merienda", cena: "Cena" };
export const MEAL_ART: Record<Meal, ArtKind> = { desayuno: "coffee", comida: "meal", merienda: "fruit", cena: "salad" };

/** Plato previsto en el menú: uno por día y comida. */
export type Dish = { id: string; date: string; meal: Meal; title: string; ingredients: string[]; kcal: number | null };
export type ShopItem = { /** Quién lo apuntó (solo con cuentas). */ user_id?: string; id: string; name: string; done: boolean; created_at: string };
/** Algo comido. `grams` es null cuando las calorías se pusieron a mano. */
export type FoodLog = {
  id: string; date: string; meal: Meal; name: string; grams: number | null; kcal: number; protein: number | null;
  source: "manual" | "foto" | "menu"; created_at: string;
};
/** Lo que Claude ve en una foto, por alimento. */
export type PhotoItem = { name: string; grams: number; kcal_100g: number; protein_100g: number };

/** kcal y proteína por 100 g; `unit` son los gramos de una pieza o ración habitual. */
export type Food = { name: string; kcal: number; protein: number; unit?: number };

// Valores medios por 100 g de parte comestible. La pasta, el arroz y las legumbres, ya cocidos salvo que se diga.
const TABLE: [string, number, number, number?][] = [
  ["Huevo", 143, 12.6, 55], ["Clara de huevo", 52, 10.9, 33], ["Tortilla de patatas", 170, 6, 130],
  ["Pechuga de pollo", 165, 31, 150], ["Muslo de pollo", 209, 26, 110], ["Pavo", 135, 29, 150], ["Fiambre de pavo", 105, 18, 20],
  ["Ternera, filete", 190, 28, 150], ["Carne picada", 250, 26, 125], ["Hamburguesa de ternera, sin pan", 250, 25, 120],
  ["Lomo de cerdo", 200, 28, 120], ["Jamón serrano", 240, 31, 20], ["Jamón cocido", 115, 19, 25], ["Chorizo", 455, 24, 15], ["Beicon", 500, 35, 15],
  ["Salmón", 206, 22, 150], ["Merluza", 90, 18, 150], ["Bacalao", 100, 23, 150], ["Atún al natural", 116, 26, 60], ["Atún en aceite escurrido", 190, 27, 60],
  ["Sardinas en aceite", 208, 25, 85], ["Gambas", 99, 24], ["Tofu", 125, 13],
  ["Arroz cocido", 130, 2.7, 180], ["Arroz crudo", 355, 7, 80], ["Pasta cocida", 155, 5.5, 200], ["Pasta cruda", 360, 12.5, 90],
  ["Pan blanco", 265, 9, 40], ["Pan integral", 250, 11, 40], ["Baguette", 275, 9, 60], ["Pan de molde", 265, 8, 28], ["Cruasán", 410, 8, 60],
  ["Avena", 375, 13, 50], ["Cereales de maíz", 370, 7.5, 30], ["Muesli", 380, 10, 50], ["Granola", 460, 10, 50], ["Quinoa cocida", 120, 4.4, 180], ["Cuscús cocido", 112, 3.8, 180],
  ["Patata cocida", 80, 2, 150], ["Patatas fritas", 310, 3.5, 150], ["Boniato", 90, 2, 150],
  ["Lentejas cocidas", 116, 9, 200], ["Garbanzos cocidos", 164, 8.9, 200], ["Alubias cocidas", 125, 8.5, 200], ["Hummus", 240, 7, 50], ["Guisantes", 81, 5.4],
  ["Leche entera", 63, 3.2, 250], ["Leche semidesnatada", 46, 3.3, 250], ["Leche desnatada", 35, 3.4, 250], ["Bebida de avena", 45, 1, 250],
  ["Yogur natural", 61, 3.5, 125], ["Yogur griego", 115, 6, 125], ["Skyr", 62, 11, 150], ["Queso fresco batido 0 %", 47, 8, 150],
  ["Queso curado", 400, 26, 30], ["Emmental", 380, 28, 30], ["Comté", 415, 27, 30], ["Mozzarella", 250, 18, 125], ["Queso de cabra", 300, 19, 30], ["Raclette", 355, 23, 30], ["Mantequilla", 745, 0.7, 10],
  ["Plátano", 89, 1.1, 120], ["Manzana", 52, 0.3, 160], ["Naranja", 47, 0.9, 160], ["Mandarina", 53, 0.8, 70], ["Pera", 57, 0.4, 160], ["Kiwi", 61, 1.1, 75], ["Uvas", 69, 0.7, 100], ["Fresas", 32, 0.7, 150], ["Arándanos", 57, 0.7, 100], ["Melón", 34, 0.8, 200], ["Sandía", 30, 0.6, 250], ["Piña", 50, 0.5, 150], ["Aguacate", 160, 2, 100], ["Dátiles", 280, 2.5, 8],
  ["Tomate", 18, 0.9, 120], ["Lechuga", 15, 1.4, 80], ["Pepino", 15, 0.7, 150], ["Zanahoria", 41, 0.9, 80], ["Brócoli", 35, 2.4, 150], ["Espinacas", 23, 2.9, 100], ["Judías verdes", 31, 1.8, 150], ["Calabacín", 17, 1.2, 200], ["Berenjena", 25, 1, 200], ["Pimiento", 28, 1, 150], ["Cebolla", 40, 1.1, 100], ["Champiñones", 22, 3.1, 100], ["Gazpacho", 45, 0.8, 250],
  ["Aceite de oliva", 884, 0, 10], ["Mayonesa", 690, 1, 15], ["Kétchup", 105, 1.2, 15], ["Miel", 304, 0.3, 20], ["Mermelada", 250, 0.4, 20], ["Azúcar", 400, 0, 5],
  ["Almendras", 580, 21, 25], ["Nueces", 654, 15, 25], ["Cacahuetes", 585, 25, 25], ["Crema de cacahuete", 600, 25, 15],
  ["Chocolate negro", 570, 8, 10], ["Chocolate con leche", 535, 7.5, 10], ["Galletas", 470, 6.5, 10], ["Helado", 205, 3.5, 100],
  ["Pizza", 265, 11, 350], ["Lasaña", 145, 8, 300], ["Paella", 155, 8, 300], ["Croquetas", 220, 7, 30], ["Kebab", 215, 12, 350], ["Quiche", 260, 9, 150],
  ["Proteína en polvo", 390, 78, 30], ["Barrita de proteínas", 370, 33, 55],
  ["Cerveza", 43, 0.5, 330], ["Vino", 83, 0.1, 150], ["Zumo de naranja", 45, 0.7, 200], ["Refresco de cola", 42, 0, 330], ["Café solo", 2, 0.1, 40],
];
export const FOODS: Food[] = TABLE.map(([name, kcal, protein, unit]) => ({ name, kcal, protein, unit }));

export const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Alimentos que encajan con lo escrito: primero los que empiezan igual. "huevos" encuentra "Huevo". */
export function searchFoods(text: string, max = 5): Food[] {
  const words = plain(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const forms = (w: string) => [w, w.replace(/s$/, ""), w.replace(/es$/, "")].filter((x) => x.length > 0);
  const score = (f: Food) => {
    const tokens = plain(f.name).split(/[\s,]+/);
    if (!words.every((w) => forms(w).some((x) => tokens.some((t) => t.startsWith(x))))) return 0;
    return forms(words[0]).some((x) => tokens[0].startsWith(x)) ? 2 : 1;
  };
  return FOODS.map((f) => [score(f), f] as const).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, max).map(([, f]) => f);
}

export const forGrams = (per100: number, grams: number) => Math.round((per100 * grams) / 100);

/** "Huevos, leche y pan" separado por comas o líneas, sin vacíos ni repetidos. */
export function splitList(text: string): string[] {
  const seen = new Set<string>();
  // La coma de un decimal ("1,5 kg") no separa.
  return text.split(/\n|;|,(?!\d)/).map((s) => s.trim()).filter((s) => s && !seen.has(plain(s)) && seen.add(plain(s)));
}

/** Lo que falta por añadir a la compra: lo que ya está pendiente no se repite. */
export function missingFrom(list: ShopItem[], names: string[]) {
  const have = new Set(list.filter((i) => !i.done).map((i) => plain(i.name)));
  return splitList(names.join("\n")).filter((n) => !have.has(plain(n)));
}

/** Comida que toca según la hora. */
export const mealAt = (hour: number): Meal => (hour < 12 ? "desayuno" : hour < 17 ? "comida" : hour < 20 ? "merienda" : "cena");

/** Número escrito con coma o punto; null si no es un número positivo. */
export function num(text: string): number | null {
  const n = Number(text.trim().replace(",", "."));
  return text.trim() && Number.isFinite(n) && n > 0 ? n : null;
}

// Gana la primera regla que encaje. Los platos combinados van antes que sus ingredientes.
const ART: [RegExp, ArtKind][] = [
  [/pizza|lasana|quiche|hamburguesa|kebab|bocadillo|sandwich/, "meal"],
  [/ensalada/, "salad"],
  [/zumo|refresco|cerveza|vino|\bagua\b/, "water"],
  [/\bcafe\b|\bte\b|infusion/, "coffee"],
  [/huevo|tortilla|clara/, "egg"],
  [/salmon|merluza|bacalao|atun|sardina|gamba|pescado|marisco/, "fish"],
  [/pollo|pavo|ternera|carne|filete|lomo|jamon|chorizo|beicon|cerdo|salchicha/, "meat"],
  [/leche|yogur|skyr|queso|emmental|comte|mozzarella|raclette|mantequilla|bebida de/, "milk"],
  [/arroz|pasta|macarr|espagueti|quinoa|cuscus|lenteja|garbanzo|alubia|avena|cereal|muesli|granola|paella|sopa|crema de verd/, "bowl"],
  [/\bpan\b|baguette|cruasan|tostada|galleta/, "bread"],
  [/platano|manzana|naranja|mandarina|pera|kiwi|uva|fresa|arandano|melon|sandia|pina|aguacate|datil|fruta|limon/, "fruit"],
  [/lechuga|tomate|pepino|brocoli|espinaca|judias verdes|calabac|berenjena|pimiento|cebolla|champi|verdura|zanahoria|gazpacho|guisante/, "salad"],
];
export const foodArt = (name: string, fallback: ArtKind = "meal"): ArtKind => ART.find(([re]) => re.test(plain(name)))?.[1] ?? fallback;
