"use client";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";

/** Aspa de borrar en dos toques: el primero pide confirmación durante 4 segundos. */
export default function DeleteButton({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const askedAt = useRef(0);

  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(t);
  }, [confirming]);

  return (
    <button type="button" className={`iconbtn ${confirming ? "confirm" : ""}`}
      aria-label={`${confirming ? "Confirmar borrado" : "Borrar"}: ${name}`}
      onClick={() => {
        if (!confirming) {
          askedAt.current = Date.now();
          setConfirming(true);
        } else if (Date.now() - askedAt.current >= 400) onDelete(); // un doble toque sin querer no borra
      }}>
      {confirming ? "Borrar" : <Icon name="x" />}
    </button>
  );
}
