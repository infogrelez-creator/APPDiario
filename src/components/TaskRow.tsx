"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import Check from "@/components/Check";
import Icon from "@/components/Icon";
import Thumb from "@/components/art/Thumb";
import { artFor } from "@/lib/illustrate";
import { useProfile } from "@/lib/profile";
import { today, type Task } from "@/lib/supabase";

const POSTPONABLE: Task["area"][] = ["grelez", "personal", "calendario"];

/** Enlace a la sección donde se hace la tarea (solo Gym y Francés). */
export const sectionLink = (area: Task["area"]) =>
  area === "gym" ? { href: "/gym", hrefLabel: "Abrir Gym" }
    : area === "frances" ? { href: "/frances", hrefLabel: "Abrir Francés" } : {};

/**
 * La fila de tarea de toda la app: casilla, dibujo y título. Al tocar el título se despliegan
 * las acciones, así borrar nunca está a un toque. `area` elige el cielo del dibujo.
 */
export default function TaskRow({ task, area, onToggle, onDelete, onPostpone, meta, href, hrefLabel, className, actions }: {
  task: Task; area: Task["area"]; onToggle: () => void; onDelete: () => void; onPostpone?: () => void;
  meta?: ReactNode; href?: string; hrefLabel?: string; className?: string;
  /** Acciones propias de la pantalla, delante de "Borrar". */
  actions?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const brand = useProfile().business === "nuiblanche";
  return (
    <div className={`task ${task.done ? "done" : ""} ${className ?? ""}`}>
      <div className="lrow">
        <span className="lead">
          <Check on={task.done} label={`${task.done ? "Desmarcar" : "Tachar"}: ${task.title}`} onClick={onToggle} />
        </span>
        <Thumb kind={artFor(task.title, area, brand && area === "grelez" ? "shirt" : undefined)} area={area} />
        <button type="button" className="task-open" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="grow">
            <span className="title">{task.title}</span>
            {meta}
          </span>
          <Icon name="down" className="chevron" />
        </button>
      </div>
      {open && (
        <div className="task-actions">
          {onPostpone && !task.done && task.due_date && task.due_date <= today() && POSTPONABLE.includes(task.area) && (
            <button type="button" className="link" onClick={onPostpone}>Pasar a mañana</button>
          )}
          {href && <Link href={href} className="link">{hrefLabel}</Link>}
          {actions}
          <button type="button" className="link error-msg" onClick={onDelete}>Borrar</button>
        </div>
      )}
    </div>
  );
}
