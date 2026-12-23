"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Top from "@/components/Top";
import { api } from "@/lib/supabase";
import { cloudEnabled, getStore, type ClientInput } from "@/lib/store";

type Mail = { id: string; subject: string; from: string; date: string; snippet: string };

const EMPTY: ClientInput = { name: "", company: "", activity: "", phone: "", email: "", met_where: "", met_when: "", notes: "" };

export default function Page() {
  return (
    <Suspense fallback={<main><p className="empty">Cargando…</p></main>}>
      <ClientCard />
    </Suspense>
  );
}

function ClientCard() {
  const id = useSearchParams().get("id");
  const isNew = !id;
  const router = useRouter();
  const [form, setForm] = useState<ClientInput>(EMPTY);
  const [saved, setSaved] = useState(true);
  const [mails, setMails] = useState<Mail[] | null>(null);
  const [mailError, setMailError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getStore().then((s) => s.client(id)).then((c) => {
      if (!c) return;
      const { id: _drop, updated_at: _drop2, ...rest } = c; // eslint-disable-line @typescript-eslint/no-unused-vars
      setForm({ ...EMPTY, ...rest });
    });
  }, [id]);

  // Correos de Gmail con este cliente (cuando Google esté conectado).
  const loadedEmail = saved ? form.email : null;
  useEffect(() => {
    if (!id || !loadedEmail || !cloudEnabled) return;
    api<{ messages: Mail[] }>(`/api/gmail?email=${encodeURIComponent(loadedEmail)}`)
      .then((r) => setMails(r.messages))
      .catch((e) => setMailError(e.message));
  }, [id, loadedEmail]);

  const set = (k: keyof ClientInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setSaved(false);
  };

  const save = async () => {
    if (!form.name.trim()) return;
    const c = await (await getStore()).saveClient(id, { ...form, name: form.name.trim() });
    setSaved(true);
    if (isNew) router.replace(`/grelez/cliente?id=${c.id}`);
  };

  const remove = async () => {
    if (id) await (await getStore()).deleteClient(id);
    router.replace("/grelez?tab=clientes");
  };

  return (
    <main>
      <Top title={isNew ? "Nuevo cliente" : form.name || "Cliente"} back="/grelez?tab=clientes" scene="grelez" stack>
        <button className="btn" onClick={save} disabled={(saved && !isNew) || !form.name.trim()}>
          {saved && !isNew ? "Guardado" : "Guardar"}
        </button>
      </Top>

      {!isNew && (form.phone || form.email) && (
        <div className="quick">
          {form.phone && <a className="btn sec" href={`tel:${form.phone}`}>Llamar</a>}
          {form.phone && <a className="btn sec" href={`https://wa.me/${form.phone.replace(/\D/g, "")}`}>WhatsApp</a>}
          {form.email && <a className="btn sec" href={`mailto:${form.email}`}>Email</a>}
        </div>
      )}

      <label className="field"><span>Nombre *</span><input value={form.name} onChange={set("name")} autoFocus={isNew} /></label>
      <label className="field"><span>Empresa</span><input value={form.company ?? ""} onChange={set("company")} /></label>
      <label className="field"><span>A qué se dedica</span><input value={form.activity ?? ""} onChange={set("activity")} /></label>
      <div className="two">
        <label className="field"><span>Teléfono</span><input value={form.phone ?? ""} onChange={set("phone")} type="tel" /></label>
        <label className="field"><span>Email</span><input value={form.email ?? ""} onChange={set("email")} type="email" /></label>
      </div>
      <div className="two">
        <label className="field"><span>Dónde lo conocí</span><input value={form.met_where ?? ""} onChange={set("met_where")} /></label>
        <label className="field"><span>Cuándo</span><input value={form.met_when ?? ""} onChange={set("met_when")} type="date" /></label>
      </div>
      <label className="field"><span>Notas</span><textarea value={form.notes ?? ""} onChange={set("notes")} placeholder="Intereses, presupuesto, próximos pasos…" /></label>

      {!isNew && form.email && (
        <>
          <h2 className="section">Correos con {form.name.split(" ")[0]}</h2>
          <div className="list">
            {!cloudEnabled ? (
              <p className="empty">Aquí verás los correos de Gmail cuando conectemos Google.</p>
            ) : mailError ? (
              <p className="empty error-msg" role="alert">{mailError}</p>
            ) : mails === null ? (
              <p className="empty">Cargando correos…</p>
            ) : mails.length === 0 ? (
              <p className="empty">No hay correos con esta dirección.</p>
            ) : (
              mails.map((m) => (
                <a key={m.id} className="mail" href={`https://mail.google.com/mail/u/0/#all/${m.id}`} target="_blank" rel="noreferrer">
                  <b>{m.subject || "(sin asunto)"}</b>
                  <span className="sub">{new Date(m.date).toLocaleDateString("es-ES")} · {m.snippet.slice(0, 90)}</span>
                </a>
              ))
            )}
          </div>
        </>
      )}

      <button className="link danger" onClick={remove}>
        {isNew ? "Cancelar" : "Eliminar ficha"}
      </button>
    </main>
  );
}
