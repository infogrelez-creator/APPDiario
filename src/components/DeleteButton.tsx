"use client";
import { useEffect, useState } from "react";
import Icon from "@/components/Icon";

/** Aspa de borrar en dos toques: el primero pide confirmación durante 4 segundos. */
export default function DeleteButton({ name, onDelete }: { name: string; onDelete: () => void }) {
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!confirming) return;
    const t = setTimeout(() => setConfirming(false), 4000);
    return () => clearTimeout(t);
  }, [confirming]);

  return (
    <button type="button" className={`iconbtn ${confirming ? "confirm" : ""}`}
      aria-label={`${confirming ? "Confirmar borrado" : "Borrar"}: ${name}`}
      onClick={() => (confirming ? onDelete() : setConfirming(true))}>
      {confirming ? "Borrar" : <Icon name="x" />}
    </button>
  );
}
