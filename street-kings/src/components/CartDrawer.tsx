"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { money } from "@/lib/types";

export default function CartDrawer() {
  const { open, setOpen, cart, products, setQty, setPay, remove, clear } = useStore();
  const [form, setForm] = useState({ nome: "", discord: "", telefono: "", note: "" });
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [orderId, setOrderId] = useState(""); const [err, setErr] = useState("");

  const lines = useMemo(() => cart.flatMap((l) => { const p = products.find((x) => x.id === l.id); return p ? [{ ...l, p }] : []; }), [cart, products]);
  const unit = (x: (typeof lines)[number]) => (x.pay === "puliti" ? x.p.pricePuliti : x.p.priceSporchi);
  const totP = lines.filter((l) => l.pay === "puliti").reduce((s, l) => s + unit(l) * l.qty, 0);
  const totS = lines.filter((l) => l.pay === "sporchi").reduce((s, l) => s + unit(l) * l.qty, 0);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setState("sending"); setErr("");
    try {
      const res = await fetch("/api/order", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items: lines.map((l) => ({ name: l.p.name, qty: l.qty, pay: l.pay, unit: unit(l) })), totalPuliti: totP, totalSporchi: totS }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Errore");
      setOrderId(data.orderId); setState("done"); clear(); setForm({ nome: "", discord: "", telefono: "", note: "" });
    } catch (x) { setErr(x instanceof Error ? x.message : "Errore"); setState("error"); }
  }
  const close = () => { setOpen(false); if (state === "done") setState("idle"); };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-sm" />
          <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 30, stiffness: 260 }}
            data-lenis-prevent className="fixed right-0 top-0 z-[70] h-full w-[min(440px,100vw)] glass !bg-ink2/95 p-6 overflow-y-auto">
            <div className="flex items-center justify-between"><h2 className="font-display font-black text-4xl">Carrello</h2><button onClick={close} aria-label="Chiudi" className="p-2 hover:text-neon"><X /></button></div>
            {state === "done" ? (
              <div className="mt-16 text-center"><p className="font-display font-black text-4xl text-neon">Ordine inviato</p><p className="mt-3 text-steel">Codice ordine</p><p className="font-mono text-xl">{orderId}</p><p className="mt-4 text-steel text-sm">Ti contatteremo su Discord o telefono IC.</p></div>
            ) : lines.length === 0 ? (
              <p className="mt-16 text-steel text-center">Il carrello è vuoto. Scegli qualcosa dal Black Market.</p>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-5">
                <ul className="space-y-3">
                  {lines.map((l) => (
                    <li key={l.id} className="rounded-xl border border-white/10 p-3">
                      <div className="flex justify-between gap-2"><span className="font-semibold">{l.p.name}</span><button type="button" onClick={() => remove(l.id)} aria-label="Rimuovi" className="text-steel hover:text-red-400"><Trash2 size={16} /></button></div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-2"><button type="button" onClick={() => setQty(l.id, l.qty - 1)} aria-label="Meno"><Minus size={16} /></button><span className="w-6 text-center">{l.qty}</span><button type="button" onClick={() => setQty(l.id, l.qty + 1)} aria-label="Più"><Plus size={16} /></button></div>
                        {l.p.payment === "entrambi" ? (
                          <select value={l.pay} onChange={(e) => setPay(l.id, e.target.value as "puliti" | "sporchi")} className="input !w-auto !py-1.5"><option value="puliti">Puliti {money(l.p.pricePuliti)}</option><option value="sporchi">Sporchi {money(l.p.priceSporchi)}</option></select>
                        ) : <span className="text-sm text-neon">{l.pay === "puliti" ? "Puliti" : "Sporchi"} {money(unit(l))}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="rounded-xl bg-white/5 p-4 space-y-1">
                  <div className="flex justify-between"><span className="text-emerald-400">Totale Soldi Puliti</span><b>{money(totP)}</b></div>
                  <div className="flex justify-between"><span className="text-fuchsia-300">Totale Soldi Sporchi</span><b>{money(totS)}</b></div>
                </div>
                <input required className="input" placeholder="Nome e Cognome IC" value={form.nome} onChange={set("nome")} />
                <input required className="input" placeholder="Tag Discord (es. mario#1234 o @mario)" value={form.discord} onChange={set("discord")} />
                <input required className="input" placeholder="Telefono IC (Lemon City)" value={form.telefono} onChange={set("telefono")} />
                <textarea className="input" rows={3} placeholder="Note aggiuntive per la consegna" value={form.note} onChange={set("note")} />
                {state === "error" && <p className="text-red-400 text-sm">{err}</p>}
                <button disabled={state === "sending"} className="btn btn-primary w-full">{state === "sending" ? "Invio in corso..." : "Invia Ordine"}</button>
              </form>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
