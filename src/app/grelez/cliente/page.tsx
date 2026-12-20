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
    <Suspense>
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
      <Top title={isNew ? "Nuevo cliente" : form.name || "Cliente"} back="/grelez?tab=clientes">
        <button className="btn" onClick={save} disabled={(saved && !isNew) || !form.name.trim()}>
          {saved && !isNew ? "Guardado" : "Guardar"}
        </button>
      </Top>

      {!isNew && (form.phone || form.email) && (
        <div className="quick">
          {form.phone && <a href={`tel:${form.phone}`}>Llamar</a>}
          {form.phone && <a href={`https://wa.me/${form.phone.replace(/\D/g, "")}`}>WhatsApp</a>}
          {form.email && <a href={`mailto:${form.email}`}>Email</a>}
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
          <div className="section">Correos con {form.name.split(" ")[0]}</div>
          <div className="list">
            {!cloudEnabled ? (
              <div className="empty">Aquí verás los correos de Gmail cuando conectemos Google.</div>
            ) : mailError ? (
              <div className="empty">{mailError}</div>
            ) : mails === null ? (
              <div className="empty">Cargando correos…</div>
            ) : mails.length === 0 ? (
              <div className="empty">No hay correos con esta dirección.</div>
            ) : (
              mails.map((m) => (
                <a key={m.id} className="mail" style={{ display: "block" }} href={`https://mail.google.com/mail/u/0/#all/${m.id}`} target="_blank" rel="noreferrer">
                  <div className="s">{m.subject || "(sin asunto)"}</div>
                  <div className="sub muted">{new Date(m.date).toLocaleDateString("es-ES")} · {m.snippet.slice(0, 90)}</div>
                </a>
              ))
            )}
          </div>
        </>
      )}

      <button className="del" style={{ marginTop: 24, fontSize: 15 }} onClick={remove}>
        {isNew ? "Cancelar" : "Eliminar ficha"}
      </button>
    </main>
  );
}
