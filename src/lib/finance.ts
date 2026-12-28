/** Finanzas personales: movimientos, categorías y formato de dinero. */
import type { ArtKind } from "./illustrate";

export type Kind = "gasto" | "ingreso";

export type Movement = {
  id: string;
  date: string; // YYYY-MM-DD
  kind: Kind;
  /** Importe en céntimos, siempre positivo: así las sumas son exactas. */
  cents: number;
  category: string;
  note: string | null;
  created_at: string;
};
export type NewMovement = Omit<Movement, "id" | "created_at">;

export type Category = { key: string; name: string; art: ArtKind };

// La clave es lo que se guarda: el nombre se puede cambiar sin tocar lo apuntado.
export const CATEGORIES: Record<Kind, Category[]> = {
  gasto: [
    { key: "super", name: "Supermercado", art: "cart" },
    { key: "restaurantes", name: "Restaurantes", art: "meal" },
    { key: "ocio", name: "Ocio", art: "ticket" },
    { key: "deporte", name: "Deporte", art: "dumbbell" },
    { key: "gasolina", name: "Gasolina", art: "car" },
    { key: "transporte", name: "Transporte", art: "train" },
    { key: "casa", name: "Casa", art: "key" },
    { key: "salud", name: "Salud", art: "health" },
    { key: "ropa", name: "Ropa", art: "shirt" },
    { key: "viajes", name: "Viajes", art: "plane" },
    { key: "suscripciones", name: "Suscripciones", art: "phone" },
    { key: "estudios", name: "Estudios", art: "book" },
    { key: "impuestos", name: "Impuestos", art: "papers" },
    { key: "regalos", name: "Regalos", art: "gift" },
    { key: "otros", name: "Otros", art: "star" },
  ],
  ingreso: [
    { key: "sueldo", name: "Sueldo", art: "invoice" },
    { key: "negocio", name: "Negocio", art: "laptop" },
    { key: "ayudas", name: "Ayudas", art: "papers" },
    { key: "devolucion", name: "Devolución", art: "parcel" },
    { key: "regalo", name: "Regalo", art: "gift" },
    { key: "otros", name: "Otros", art: "star" },
  ],
};

export const categoryOf = (kind: Kind, key: string): Category =>
  CATEGORIES[kind].find((c) => c.key === key) ?? { key, name: key, art: "star" };

const MAX_CENTS = 100_000_000; // un millón de euros: por encima es una errata

/** "12,50", "12.5", "1.234,56" o "1.200 €" → céntimos. null si no es un importe válido. */
export function parseAmount(text: string): number | null {
  let s = text.replace(/[\s€]/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g, "");
  s = s.replace(",", ".");
  if (!/^(\d+(\.\d{0,2})?|\.\d{1,2})$/.test(s)) return null;
  const cents = Math.round(Number(s) * 100);
  return cents > 0 && cents <= MAX_CENTS ? cents : null;
}

const EUR = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", useGrouping: "always" });
export const money = (cents: number) => EUR.format(cents / 100);
/** Con signo: los gastos llevan menos y los ingresos, más. */
export const signed = (m: Pick<Movement, "kind" | "cents">) => `${m.kind === "gasto" ? "−" : "+"}${money(m.cents)}`;

export const total = (ms: Movement[], kind: Kind) => ms.reduce((n, m) => (m.kind === kind ? n + m.cents : n), 0);

/** Suma por categoría, de mayor a menor. */
export function byCategory(ms: Movement[], kind: Kind) {
  const sums = new Map<string, number>();
  for (const m of ms) if (m.kind === kind) sums.set(m.category, (sums.get(m.category) ?? 0) + m.cents);
  return [...sums].map(([key, cents]) => ({ ...categoryOf(kind, key), cents })).sort((a, b) => b.cents - a.cents);
}

/** Meses como "YYYY-MM". */
export function addMonths(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const i = y * 12 + m - 1 + n;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`;
}
export function monthRange(month: string): [string, string] {
  const [y, m] = month.split("-").map(Number);
  return [`${month}-01`, `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`];
}
