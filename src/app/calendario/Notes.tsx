"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Carousel from "@/components/Carousel";
import DeleteButton from "@/components/DeleteButton";
import Thumb from "@/components/art/Thumb";
import { getStore } from "@/lib/store";
import type { Note } from "@/lib/supabase";
import { useAutosave } from "./useAutosave";

type Draft = Pick<Note, "id" | "text"> & { isNew?: boolean };

/** La primera línea hace de título. */
const split = (text: string) => {
  const [title, ...rest] = text.trim().split("\n");
  return { title, body: rest.join("\n").trim() };
};

/** Notas sueltas: tarjetas en carrusel que se abren para escribir. */
export default function Notes() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [version, setVersion] = useState(0);

  const load = useCallback(async () => setNotes(await (await getStore()).notes().catch(() => [])), []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona
    load();
  }, [load]);

  const close = async () => {
    setEditing(null);
    await load();
    setVersion((v) => v + 1);
  };

  return (
    <>
      <Carousel title="Notas" resetKey={version}
        action={<button type="button" className="link" onClick={() => setEditing({ id: crypto.randomUUID(), text: "", isNew: true })}>Nueva nota</button>}>
        {notes?.map((n) => {
          const { title, body } = split(n.text);
          return (
            <button key={n.id} type="button" className="note-card" onClick={() => setEditing(n)}>
              <b>{title}</b>
              <span>{body}</span>
            </button>
          );
        })}
        {notes?.length === 0 && (
          <p className="empty-line" style={{ width: "100%" }}>
            <Thumb kind="writing" area="calendario" />Ideas, listas o lo que quieras tener a mano.
          </p>
        )}
      </Carousel>
      {editing && <Editor key={editing.id} note={editing} onClose={close} />}
    </>
  );
}

function Editor({ note, onClose }: { note: Draft; onClose: () => void }) {
  const [text, setText] = useState(note.text);
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const last = useRef<Promise<void>>(Promise.resolve());
  const { change, flush } = useAutosave((t) => {
    // En fila: así una escritura lenta no pisa a la siguiente.
    last.current = last.current.then(async () => {
      const s = await getStore();
      await (t.trim() ? s.saveNote({ id: note.id, text: t, date: null }) : s.deleteNote(note.id));
    }).catch(() => {});
  });

  useEffect(() => {
    const el = dialog.current!;
    if (!el.open) el.showModal();
    const a = area.current!;
    a.focus();
    a.setSelectionRange(a.value.length, a.value.length);
  }, []);

  const finish = async () => {
    flush();
    await last.current;
    onClose();
  };
  const remove = () => {
    change("");
    dialog.current!.close();
  };

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="nota-titulo" onClose={finish}>
      <div className="sheet-head">
        <Thumb kind="writing" area="calendario" />
        <h2 id="nota-titulo">{note.isNew ? "Nueva nota" : "Nota"}</h2>
        <button type="button" className="btn compact" onClick={() => dialog.current!.close()}>Listo</button>
      </div>
      <textarea ref={area} className="paper" value={text} placeholder="La primera línea será el título" aria-label="Texto de la nota"
        onChange={(e) => {
          setText(e.target.value);
          change(e.target.value);
        }} />
      {text.trim() && <div><DeleteButton name="esta nota" label="Borrar nota" onDelete={remove} /></div>}
    </dialog>
  );
}
