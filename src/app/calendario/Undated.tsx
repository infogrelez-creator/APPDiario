"use client";
import { useCallback, useEffect, useState } from "react";
import Carousel from "@/components/Carousel";
import TaskRow from "@/components/TaskRow";
import Thumb from "@/components/art/Thumb";
import { getStore } from "@/lib/store";
import type { Task } from "@/lib/supabase";
import DateLink from "./DateLink";

const PER_PAGE = 3;

/** Lo que tiene que pasar pero aún no tiene día. */
export default function Undated({ today, version, onAdd }: { today: string; version: number; onAdd: () => void }) {
  const [items, setItems] = useState<Task[] | null>(null);

  const load = useCallback(async () => {
    const fresh = await (await getStore()).undated().catch(() => [] as Task[]);
    // Las tachadas se quedan a la vista hasta salir de la pantalla, por si fue sin querer.
    setItems((old) => [...fresh, ...(old ?? []).filter((t) => t.done && !fresh.some((f) => f.id === t.id))]
      .sort((a, b) => b.created_at.localeCompare(a.created_at)));
  }, []);

  useEffect(() => {
    let off = () => {};
    let gone = false;
    getStore().then((s) => {
      if (gone) return;
      off = s.onTasksChange(load);
      load();
    });
    return () => {
      gone = true;
      off();
    };
  }, [load, version]);

  const patch = async (t: Task, p: Partial<Task>) => {
    setItems((xs) => xs?.map((x) => (x.id === t.id ? { ...x, ...p } : x)).filter((x) => !x.due_date) ?? null);
    await (await getStore()).updateTask(t.id, p);
  };
  const remove = async (t: Task) => {
    setItems((xs) => xs?.filter((x) => x.id !== t.id) ?? null);
    await (await getStore()).deleteTask(t.id);
  };

  const pages = Array.from({ length: Math.ceil((items?.length ?? 0) / PER_PAGE) }, (_, i) => items!.slice(i * PER_PAGE, (i + 1) * PER_PAGE));
  return (
    <Carousel title="Sin fecha" className="undated" resetKey={version}
      action={<button type="button" className="link" onClick={onAdd}>Añadir</button>}>
      {pages.map((page, i) => (
        <div key={i} className="list">
          {page.map((t) => (
            <TaskRow key={t.id} task={t} area={t.area === "calendario" ? "personal" : t.area}
              onToggle={() => patch(t, { done: !t.done })} onDelete={() => remove(t)}
              actions={!t.done && (
                <>
                  <button type="button" className="link" onClick={() => patch(t, { due_date: today })}>Pasar a hoy</button>
                  <DateLink label="Poner día" aria={`Poner día: ${t.title}`} min={today} onPick={(d) => patch(t, { due_date: d })} />
                </>
              )} />
          ))}
        </div>
      ))}
      {items?.length === 0 && (
        <p className="empty-line" style={{ width: "100%" }}>
          <Thumb kind="star" area="calendario" />Lo que tiene que pasar y aún no tiene día.
        </p>
      )}
    </Carousel>
  );
}
