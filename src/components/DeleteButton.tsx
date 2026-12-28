"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";

/** Aspa de borrar en dos toques: el primero pide confirmación durante 4 segundos. Con `label`, texto en vez de aspa. */
export default function DeleteButton({ name, label, onDelete }: { name: string; label?: string; onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const askedAt = useRef(0);

  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(t);
  }, [confirming]);

  return (
    <button type="button" className={label ? "link error-msg" : `iconbtn ${confirming ? "confirm" : ""}`}
      aria-label={`${confirming ? "Confirmar borrado" : "Borrar"}: ${name}`}
      onClick={() => {
        if (!confirming) {
          askedAt.current = Date.now();
          setConfirming(true);
        } else if (Date.now() - askedAt.current >= 400) onDelete(); // un doble toque sin querer no borra
      }}>
      {label ? (confirming ? "Toca otra vez para borrar" : label) : confirming ? "Borrar" : <Icon name="x" />}
    </button>
  );
}
