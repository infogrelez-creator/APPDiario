"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Check from "@/components/Check";
import DeleteButton from "@/components/DeleteButton";
import Icon from "@/components/Icon";
import WeekNav from "@/components/WeekNav";
import Thumb, { Empty } from "@/components/art/Thumb";
import {
  MEALS, MEAL_ART, MEAL_LABEL, foodArt, forGrams, mealAt, missingFrom, num, plain, searchFoods, splitList,
  type Dish, type Food, type FoodLog, type Meal, type PhotoItem, type ShopItem,
} from "@/lib/food";
import { foodStore } from "@/lib/food-store";
import { addDays, weekDays, weekStart } from "@/lib/gym";
import { useProfile } from "@/lib/profile";
import { cloudEnabled } from "@/lib/store";
import { api } from "@/lib/supabase";

type Part = "comidas" | "compra" | "calorias";
const PARTS: [Part, string][] = [["comidas", "Comidas"], ["compra", "Compra"], ["calorias", "Calorías"]];
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString("es-ES", o);
const kcalText = (n: number) => `${n.toLocaleString("es-ES", { useGrouping: "always" })} kcal`;
const errorText = (e: unknown) => (e instanceof Error ? e.message : "Algo ha fallado. Vuelve a intentarlo.");

/** Menú de Gym: qué comer cada día, la lista de la compra y las calorías. */
export default function Menu({ today }: { today: string }) {
  const [part, setPart] = useState<Part>("comidas");
  return (
    <>
      <div className="chips" role="group" aria-label="Apartados del menú">
        {PARTS.map(([key, text]) => (
          <button key={key} className="chip" aria-pressed={part === key} onClick={() => setPart(key)}>{text}</button>
        ))}
      </div>
      {part === "comidas" && <Comidas today={today} />}
      {part === "compra" && <Compra today={today} />}
      {part === "calorias" && <Calorias today={today} />}
    </>
  );
}

/* ───────────────────────── COMIDAS ───────────────────────── */

function Comidas({ today }: { today: string }) {
  const [day, setDay] = useState(today);
  const ws = weekStart(day);
  const [dishes, setDishes] = useState<Dish[] | null>(null);
  const [previous, setPrevious] = useState<Dish[]>([]);
  const [open, setOpen] = useState<Meal | null>(null);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const all = await foodStore.dishes(addDays(ws, -7), addDays(ws, 6));
    setDishes(all.filter((d) => d.date >= ws));
    setPrevious(all.filter((d) => d.date < ws));
  }, [ws]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load().catch((e) => setMsg(errorText(e)));
  }, [load]);

  const go = (d: string) => { setDay(d); setOpen(null); setMsg(""); };
  const run = async (action: () => Promise<string>) => {
    try {
      const done = await action();
      await load();
      setMsg(done);
    } catch (e) {
      setMsg(errorText(e));
    }
  };

  const toShopping = (d: Dish) => run(async () => {
    const missing = missingFrom(await foodStore.shopping(), d.ingredients);
    if (missing.length) await foodStore.addShopping(missing);
    return missing.length ? `Añadido a la compra: ${missing.join(", ")}.` : "Ya estaba todo en la compra.";
  });
  const eaten = (d: Dish) => run(async () => {
    await foodStore.addLog([{ date: d.date, meal: d.meal, name: d.title, grams: null, kcal: d.kcal!, protein: null, source: "menu" }]);
    return `${d.title}: ${kcalText(d.kcal!)} anotadas en Calorías.`;
  });
  const repeat = () => run(async () => {
    for (const { title, ingredients, kcal, meal, date } of previous) {
      await foodStore.saveDish({ title, ingredients, kcal, meal, date: addDays(date, 7) });
    }
    return "Menú copiado. Cambia lo que quieras.";
  });

  if (!dishes) return <p className="empty">{msg || "Cargando…"}</p>;
  return (
    <>
      <WeekNav
        label={`${fmt(ws, { day: "numeric", month: "short" })} – ${fmt(addDays(ws, 6), { day: "numeric", month: "short" })}`}
        onPrev={() => go(addDays(day, -7))} onNext={() => go(addDays(day, 7))}
      />
      <div className="week" role="group" aria-label="Día">
        {weekDays(ws).map((d) => (
          <button key={d} className="day" aria-pressed={d === day} aria-label={fmt(d, { weekday: "long", day: "numeric", month: "long" })} onClick={() => go(d)}>
            <span>{fmt(d, { weekday: "short" }).replace(".", "")}</span><b>{fmt(d, { day: "numeric" })}</b>
          </button>
        ))}
      </div>

      <div className="list">
        {MEALS.map((meal) => {
          const dish = dishes.find((d) => d.date === day && d.meal === meal);
          return (
            <div key={meal} className="event">
              <button className="row" aria-expanded={open === meal} onClick={() => { setOpen(open === meal ? null : meal); setMsg(""); }}>
                <Thumb kind={dish ? foodArt(dish.title, MEAL_ART[meal]) : MEAL_ART[meal]} area="gym" />
                <span className="grow">
                  <span className="sub">{MEAL_LABEL[meal]}{dish?.kcal ? ` · ${kcalText(dish.kcal)}` : ""}</span>
                  <span className={dish ? "title" : "muted"}>{dish?.title ?? "Sin decidir"}</span>
                </span>
                <Icon name="down" className="chevron" />
              </button>
              {open === meal && (
                <DishForm
                  key={dish?.id ?? "nuevo"} dish={dish} mealName={MEAL_LABEL[meal]}
                  onSave={(d) => run(async () => { await foodStore.saveDish({ ...d, date: day, meal }); setOpen(null); return ""; })}
                  onDelete={(d) => run(async () => { await foodStore.deleteDish(d.id); return ""; })}
                  onShop={toShopping} onEaten={eaten} msg={msg}
                />
              )}
            </div>
          );
        })}
      </div>
      {!open && <p className="hint" role="status" style={{ marginTop: 12 }}>{msg}</p>}

      {dishes.length === 0 && previous.length > 0 && (
        <button className="btn sec block" onClick={repeat}>Repetir el menú de la semana anterior</button>
      )}
    </>
  );
}

function DishForm({ dish, mealName, onSave, onDelete, onShop, onEaten, msg }: {
  dish?: Dish; mealName: string; msg: string; onSave: (d: Pick<Dish, "title" | "ingredients" | "kcal">) => void;
  onDelete: (d: Dish) => void; onShop: (d: Dish) => void; onEaten: (d: Dish) => void;
}) {
  const [title, setTitle] = useState(dish?.title ?? "");
  const [ingredients, setIngredients] = useState(dish?.ingredients.join(", ") ?? "");
  const [kcal, setKcal] = useState(dish?.kcal ? String(dish.kcal) : "");
  const n = num(kcal);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim()) onSave({ title: title.trim(), ingredients: splitList(ingredients), kcal: n ? Math.round(n) : null });
  };
  return (
    <form className="food-form" onSubmit={submit}>
      {dish && (
        <div className="chips">
          {dish.ingredients.length > 0 && <button type="button" className="chip" onClick={() => onShop(dish)}>Añadir a la compra</button>}
          {dish.kcal && <button type="button" className="chip" onClick={() => onEaten(dish)}>Me lo he comido</button>}
        </div>
      )}
      <p className="hint" role="status">{msg}</p>
      <label className="field"><span>Plato</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`¿Qué hay de ${mealName.toLowerCase()}?`} /></label>
      <label className="field"><span>Ingredientes, separados por comas</span><input value={ingredients} onChange={(e) => setIngredients(e.target.value)} placeholder="Pollo, arroz, pimiento" /></label>
      <label className="field"><span>Calorías (opcional)</span><input inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value)} /></label>
      <button className="btn block" disabled={!title.trim()}>Guardar plato</button>
      {dish && <DeleteButton name={dish.title} label="Borrar plato" onDelete={() => onDelete(dish)} />}
    </form>
  );
}

/* ───────────────────────── COMPRA ───────────────────────── */

function Compra({ today }: { today: string }) {
  const { mates } = useProfile();
  const [items, setItems] = useState<ShopItem[] | null>(null);
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => setItems(await foodStore.shopping()), []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load().catch((e) => setMsg(errorText(e)));
    return foodStore.onShoppingChange(() => { load().catch(() => {}); });
  }, [load]);

  const run = async (action: () => Promise<string | void>) => {
    try {
      const done = await action();
      await load();
      setMsg(done ?? "");
    } catch (e) {
      setMsg(errorText(e));
    }
  };
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const names = splitList(text);
    if (!names.length) return;
    run(async () => {
      const missing = missingFrom(await foodStore.shopping(), names);
      if (missing.length) await foodStore.addShopping(missing);
      setText("");
      return missing.length < names.length ? "Lo que ya estaba en la lista no se ha repetido." : "";
    });
  };
  const fromMenu = () => run(async () => {
    const dishes = await foodStore.dishes(today, addDays(today, 6));
    const names = dishes.flatMap((d) => d.ingredients);
    if (!names.length) return "Los platos de los próximos 7 días no tienen ingredientes todavía. Ponlos en Comidas.";
    const missing = missingFrom(await foodStore.shopping(), names);
    if (missing.length) await foodStore.addShopping(missing);
    return missing.length ? `Añadido: ${missing.join(", ")}.` : "Ya estaba todo en la lista.";
  });

  if (!items) return <p className="empty">{msg || "Cargando…"}</p>;
  const pending = items.filter((i) => !i.done), bought = items.filter((i) => i.done);
  const by = (i: ShopItem) => mates.find((m) => m.user_id === i.user_id)?.name;
  const row = (i: ShopItem) => (
    <div key={i.id} className={`row lrow ${i.done ? "done" : ""}`}>
      <span className="lead"><Check on={i.done} label={`Comprado: ${i.name}`} onClick={() => run(() => foodStore.setBought(i.id, !i.done))} /></span>
      <Thumb kind={foodArt(i.name, "cart")} area="gym" />
      <span className="grow">
        <span className="title">{i.name}</span>
        {by(i) && <span className="sub">Lo apuntó {by(i)}</span>}
      </span>
      <DeleteButton name={i.name} onDelete={() => run(() => foodStore.deleteShopping([i.id]))} />
    </div>
  );
  return (
    <>
      <form className="add" onSubmit={add}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Huevos, leche, 2 kg de arroz" aria-label="Alimentos para comprar, separados por comas" enterKeyHint="done" />
        <button className="btn square" aria-label="Añadir a la compra"><Icon name="plus" /></button>
      </form>
      {mates.length > 0 && <p className="hint">Lista compartida con {mates.map((m) => m.name).join(" y ")}.</p>}
      <button className="btn sec block" onClick={fromMenu}>Añadir lo del menú de los próximos 7 días</button>
      <p className="hint" role="status" style={{ marginTop: 8 }}>{msg}</p>
      <div className="list">
        {pending.length ? pending.map(row) : <Empty kind="cart" area="gym">{bought.length ? "Ya lo tienes todo." : "Nada que comprar."}</Empty>}
      </div>
      {bought.length > 0 && (
        <>
          <div className="section-row">
            <h2 className="section">Comprado</h2>
            <DeleteButton name="todo lo comprado" label="Vaciar" onDelete={() => run(() => foodStore.deleteShopping(bought.map((i) => i.id)))} />
          </div>
          <div className="list">{bought.map(row)}</div>
        </>
      )}
    </>
  );
}

/* ───────────────────────── CALORÍAS ───────────────────────── */

type NewLog = Omit<FoodLog, "id" | "created_at" | "date" | "meal">;

function Calorias({ today }: { today: string }) {
  const [day, setDay] = useState(today);
  const [log, setLog] = useState<FoodLog[] | null>(null);
  const [goal, setGoal] = useState<number | null>(null);
  const [recent, setRecent] = useState<FoodLog[]>([]);
  const [meal, setMeal] = useState<Meal>(() => mealAt(new Date().getHours()));
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const [all, g] = await Promise.all([foodStore.log(addDays(today, -30), today), foodStore.goal()]);
    setRecent(all);
    setLog(day >= addDays(today, -30) ? all.filter((l) => l.date === day) : await foodStore.log(day, day));
    setGoal(g);
  }, [day, today]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load().catch((e) => setMsg(errorText(e)));
  }, [load]);

  const run = async (action: () => Promise<void>) => {
    try {
      await action();
      await load();
      setMsg("");
      return true;
    } catch (e) {
      setMsg(errorText(e));
      return false;
    }
  };
  const add = (entries: NewLog[]) => run(() => foodStore.addLog(entries.map((e) => ({ ...e, date: day, meal }))));

  if (!log) return <p className="empty">{msg || "Cargando…"}</p>;
  const total = log.reduce((n, l) => n + l.kcal, 0);
  const protein = Math.round(log.reduce((n, l) => n + Number(l.protein ?? 0), 0));
  return (
    <>
      <div className="weeknav">
        <button type="button" className="btn sec square" onClick={() => setDay(addDays(day, -1))} aria-label="Día anterior"><Icon name="back" /></button>
        <b aria-live="polite">{day === today ? "Hoy" : day === addDays(today, -1) ? "Ayer" : fmt(day, { weekday: "short", day: "numeric", month: "short" })}</b>
        <button type="button" className="btn sec square" onClick={() => setDay(addDays(day, 1))} disabled={day === today} aria-label="Día siguiente"><Icon name="next" /></button>
      </div>

      <Total total={total} protein={protein} partial={log.some((l) => l.protein === null)} goal={goal} onGoal={(g) => run(() => foodStore.saveGoal(g))} />

      <div className="chips meals" role="group" aria-label="¿En qué comida?">
        {MEALS.map((m) => <button key={m} className="chip" aria-pressed={meal === m} onClick={() => setMeal(m)}>{MEAL_LABEL[m]}</button>)}
      </div>
      <AddFood recent={recent} onAdd={(e) => add([e])} />
      <Photo onAdd={add} />
      {msg && <p className="error-msg" role="alert">{msg}</p>}

      {log.length === 0 && <div className="list" style={{ marginTop: 18 }}><Empty kind="meal" area="gym">Nada anotado este día.</Empty></div>}
      {MEALS.map((m) => {
        const rows = log.filter((l) => l.meal === m);
        return rows.length > 0 && (
          <section key={m}>
            <h2 className="section">{MEAL_LABEL[m]} · {kcalText(rows.reduce((n, l) => n + l.kcal, 0))}</h2>
            <div className="list">
              {rows.map((l) => (
                <div key={l.id} className="row">
                  <Thumb kind={foodArt(l.name)} area="gym" />
                  <div className="grow">
                    <div className="title">{l.name}</div>
                    {l.grams && <div className="sub">{Math.round(l.grams)} g</div>}
                  </div>
                  <div className="value">{kcalText(l.kcal)}</div>
                  <DeleteButton name={l.name} onDelete={() => run(() => foodStore.deleteLog(l.id))} />
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

function Total({ total, protein, partial, goal, onGoal }: { total: number; protein: number; partial: boolean; goal: number | null; onGoal: (g: number | null) => Promise<boolean> }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");
  const left = goal ? goal - total : 0;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = num(text);
    if (await onGoal(n ? Math.round(n) : null)) setEditing(false);
  };
  return (
    <>
      <section className="panel" aria-label="Total del día">
        <div className="kcal-top">
          <div><b>{kcalText(total)}</b><span>{goal ? (left >= 0 ? `Te quedan ${kcalText(left)}` : `${kcalText(-left)} por encima`) : "en total"}</span></div>
          <div><b>{protein} g</b><span>{partial ? "de proteína, al menos" : "de proteína"}</span></div>
        </div>
        {goal && <div className="fr-bar" aria-hidden="true"><div style={{ width: `${Math.min(100, (total / goal) * 100)}%` }} /></div>}
        <button className="link" aria-expanded={editing} onClick={() => { setText(goal ? String(goal) : ""); setEditing(!editing); }}>
          {goal ? `Objetivo: ${kcalText(goal)}` : "Poner un objetivo diario"}
        </button>
      </section>
      {editing && (
        <form className="add" onSubmit={save}>
          <input autoFocus inputMode="numeric" value={text} onChange={(e) => setText(e.target.value)} placeholder="Kcal al día (vacío: sin objetivo)" aria-label="Objetivo de kcal al día" />
          <button className="btn sec">Guardar</button>
        </form>
      )}
    </>
  );
}

function AddFood({ recent, onAdd }: { recent: FoodLog[]; onAdd: (e: NewLog) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [food, setFood] = useState<Food | "otro" | null>(null);
  const [amount, setAmount] = useState("");
  const [byUnit, setByUnit] = useState(false);
  const [kcal, setKcal] = useState("");

  const q = plain(text);
  const matches = food ? [] : searchFoods(text);
  // Lo que Pedro ya puso a mano otras veces se ofrece con sus calorías.
  const own = food || !q ? [] : [...new Map(
    recent.filter((l) => l.grams === null && plain(l.name).includes(q)).map((l) => [plain(l.name), l]),
  ).values()].slice(-3);

  const reset = () => { setText(""); setFood(null); setKcal(""); };
  const pick = (f: Food) => { setFood(f); setByUnit(!!f.unit); setAmount(f.unit ? "1" : "100"); };
  const n = num(amount);
  const grams = food && food !== "otro" && n ? n * (byUnit ? food.unit! : 1) : null;
  const manual = num(kcal);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    let entry: NewLog;
    if (food === "otro") {
      if (!manual || !text.trim()) return;
      entry = { name: text.trim(), grams: null, kcal: Math.round(manual), protein: null, source: "manual" };
    } else {
      if (!food || !grams) return;
      entry = { name: food.name, grams, kcal: forGrams(food.kcal, grams), protein: Math.round(food.protein * grams) / 100, source: "manual" };
    }
    if (await onAdd(entry)) reset();
  };

  if (!food) {
    return (
      <>
        <div className="add"><input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="¿Qué has comido?" aria-label="Buscar alimento" autoComplete="off" /></div>
        {q && (
          <div className="list" style={{ marginBottom: 12 }}>
            {own.map((l) => (
              <button key={l.id} className="row" onClick={async () => { if (await onAdd({ name: l.name, grams: null, kcal: l.kcal, protein: l.protein, source: "manual" })) reset(); }}>
                <Thumb kind={foodArt(l.name)} area="gym" /><span className="grow title">{l.name}</span><span className="value">{kcalText(l.kcal)}</span>
              </button>
            ))}
            {matches.map((f) => (
              <button key={f.name} className="row" onClick={() => pick(f)}>
                <Thumb kind={foodArt(f.name)} area="gym" /><span className="grow title">{f.name}</span><span className="sub">{f.kcal} kcal / 100 g</span>
              </button>
            ))}
            <button className="row" onClick={() => setFood("otro")}>
              <Thumb kind="meal" area="gym" /><span className="grow title">Poner mis calorías a «{text.trim()}»</span><Icon name="plus" />
            </button>
          </div>
        )}
      </>
    );
  }
  return (
    <form className="list" style={{ marginBottom: 12 }} onSubmit={submit}>
      <div className="row">
        <Thumb kind={foodArt(food === "otro" ? text : food.name)} area="gym" />
        <span className="grow title">{food === "otro" ? text.trim() : food.name}</span>
        {grams && food !== "otro" && <span className="value" aria-live="polite">{kcalText(forGrams(food.kcal, grams))}</span>}
        <button type="button" className="iconbtn" aria-label="Elegir otro alimento" onClick={() => setFood(null)}><Icon name="x" /></button>
      </div>
      <div className="food-form">
        {food === "otro" ? (
          <label className="field"><span>Calorías en total</span><input autoFocus inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value)} /></label>
        ) : (
          <>
            {food.unit && (
              <div className="chips" role="group" aria-label="Medir en">
                <button type="button" className="chip" aria-pressed={byUnit} onClick={() => { setByUnit(true); setAmount("1"); }}>Raciones de {food.unit} g</button>
                <button type="button" className="chip" aria-pressed={!byUnit} onClick={() => { setByUnit(false); setAmount(String(grams ? Math.round(grams) : food.unit)); }}>Gramos</button>
              </div>
            )}
            <label className="field"><span>{byUnit ? "Raciones" : "Gramos"}</span><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
          </>
        )}
        <button className="btn block" disabled={food === "otro" ? !manual : !grams}>Añadir</button>
      </div>
    </form>
  );
}

/** Reduce la foto en el móvil (lado mayor de 1.568 px) para que suba rápido. Devuelve el JPEG en base64. */
async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, 1568 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * k);
  canvas.height = Math.round(img.height * k);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return canvas.toDataURL("image/jpeg", 0.85).split(",")[1];
}

function Photo({ onAdd }: { onAdd: (e: NewLog[]) => Promise<boolean> }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [items, setItems] = useState<(PhotoItem & { text: string })[] | null>(null);

  const read = async (file: File) => {
    setBusy(true);
    setMsg("");
    try {
      const image = await shrink(file).catch(() => { throw new Error("No se puede abrir esa foto. Prueba con otra."); });
      const r = await api<{ items: PhotoItem[]; note: string }>("/api/gym/food-photo", { image });
      setItems(r.items.length ? r.items.map((i) => ({ ...i, text: String(Math.round(i.grams)) })) : null);
      setMsg(r.note || (r.items.length ? "" : "No veo comida en la foto."));
    } catch (e) {
      setMsg(errorText(e));
    }
    setBusy(false);
  };

  const valid = (items ?? []).flatMap((i) => { const g = num(i.text); return g ? [{ ...i, grams: g }] : []; });
  const save = async () => {
    const ok = await onAdd(valid.map((i) => ({
      name: i.name, grams: i.grams, kcal: forGrams(i.kcal_100g, i.grams), protein: Math.round(i.protein_100g * i.grams) / 100, source: "foto",
    })));
    if (ok) { setItems(null); setMsg(""); }
  };

  return (
    <>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) read(f); }} />
      <button className="btn sec block" disabled={busy} onClick={() => {
        if (cloudEnabled) input.current?.click();
        else setMsg("La foto se activa cuando conectemos la app con Claude. De momento, busca cada alimento arriba.");
      }}>
        {busy ? "Claude está mirando la foto…" : "Contar con una foto"}
      </button>
      <p className="hint" role="status" style={{ marginTop: 8 }}>{msg}</p>
      {items && (
        <div className="list">
          {items.map((i, k) => (
            <div key={k} className="row">
              <Thumb kind={foodArt(i.name)} area="gym" />
              <span className="grow"><span className="title">{i.name}</span><span className="sub">{kcalText(forGrams(i.kcal_100g, num(i.text) ?? 0))}</span></span>
              <input className="grams" inputMode="decimal" value={i.text} aria-label={`Gramos de ${i.name}`} onChange={(e) => setItems(items.map((x, j) => (j === k ? { ...x, text: e.target.value } : x)))} />
              <span className="sub">g</span>
              <button className="iconbtn" aria-label={`Quitar: ${i.name}`} onClick={() => setItems(items.length > 1 ? items.filter((_, j) => j !== k) : null)}><Icon name="x" /></button>
            </div>
          ))}
          <div className="food-form">
            <p className="hint">Es una estimación. Corrige los gramos si los sabes.</p>
            <button className="btn block" disabled={!valid.length} onClick={save}>Añadir {kcalText(valid.reduce((n, i) => n + forGrams(i.kcal_100g, i.grams), 0))}</button>
          </div>
        </div>
      )}
    </>
  );
}
