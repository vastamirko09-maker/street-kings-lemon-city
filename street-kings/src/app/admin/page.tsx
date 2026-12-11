"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { CATEGORIES, money, type Category, type Payment, type Product } from "@/lib/types";

const empty: Product = { id: "", name: "", category: "Performance & Tuning", description: "", pricePuliti: 0, priceSporchi: 0, payment: "entrambi", available: true, image: "" };

function Form({ initial, onSave, onCancel }: { initial: Product; onSave: (p: Product) => void; onCancel: () => void }) {
  const [p, setP] = useState<Product>(initial);
  const num = (k: "pricePuliti" | "priceSporchi") => (e: React.ChangeEvent<HTMLInputElement>) => setP({ ...p, [k]: Math.max(0, Number(e.target.value) || 0) });
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSave(p); }} className="glass rounded-2xl p-5 grid gap-3 sm:grid-cols-2">
      <input required className="input" placeholder="Nome" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
      <select className="input" value={p.category} onChange={(e) => setP({ ...p, category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
      <textarea className="input sm:col-span-2" rows={2} placeholder="Descrizione" value={p.description} onChange={(e) => setP({ ...p, description: e.target.value })} />
      <label className="text-xs text-steel">Prezzo Puliti<input type="number" className="input mt-1" value={p.pricePuliti} onChange={num("pricePuliti")} /></label>
      <label className="text-xs text-steel">Prezzo Sporchi<input type="number" className="input mt-1" value={p.priceSporchi} onChange={num("priceSporchi")} /></label>
      <select className="input" value={p.payment} onChange={(e) => setP({ ...p, payment: e.target.value as Payment })}><option value="puliti">Solo Puliti</option><option value="sporchi">Solo Sporchi</option><option value="entrambi">Entrambi</option></select>
      <select className="input" value={p.available ? "1" : "0"} onChange={(e) => setP({ ...p, available: e.target.value === "1" })}><option value="1">Disponibile</option><option value="0">Esaurito</option></select>
      <input className="input sm:col-span-2" placeholder="URL immagine (opzionale)" value={p.image ?? ""} onChange={(e) => setP({ ...p, image: e.target.value })} />
      <div className="sm:col-span-2 flex gap-2"><button className="btn btn-primary"><Check size={16} />Salva</button><button type="button" onClick={onCancel} className="btn btn-ghost"><X size={16} />Annulla</button></div>
    </form>
  );
}

export default function AdminPage() {
  const { products, setProducts } = useStore();
  const [auth, setAuth] = useState(false); const [pw, setPw] = useState(""); const [err, setErr] = useState("");
  const [editing, setEditing] = useState<string | null>(null); // id | "new"

  async function login(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
    if (r.ok) setAuth(true); else setErr((await r.json()).error ?? "Errore");
  }
  const save = (p: Product) => {
    setProducts(p.id ? products.map((x) => (x.id === p.id ? p : x)) : [...products, { ...p, id: "p" + Date.now().toString(36) }]);
    setEditing(null);
  };
  const toggle = (p: Product) => setProducts(products.map((x) => (x.id === p.id ? { ...x, available: !x.available } : x)));
  const del = (p: Product) => { if (confirm(`Eliminare "${p.name}"?`)) setProducts(products.filter((x) => x.id !== p.id)); };

  if (!auth) return (
    <main className="min-h-screen grid place-items-center px-5">
      <form onSubmit={login} className="glass rounded-3xl p-8 w-full max-w-sm space-y-4">
        <h1 className="font-display font-black text-4xl">Admin</h1>
        <input type="password" autoFocus className="input" placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} />
        {err && <p className="text-red-400 text-sm">{err}</p>}
        <button className="btn btn-primary w-full">Entra</button>
        <Link href="/" className="block text-center text-sm text-steel hover:text-white">Torna al sito</Link>
      </form>
    </main>
  );

  return (
    <main className="max-w-4xl mx-auto px-5 py-12">
      <div className="flex items-center justify-between"><h1 className="font-display font-black text-5xl">Gestione prodotti</h1><Link href="/" className="text-sm text-steel hover:text-white">Sito</Link></div>
      <button onClick={() => setEditing("new")} className="btn btn-primary mt-6"><Plus size={16} />Nuovo prodotto</button>
      <div className="mt-6 space-y-3">
        {editing === "new" && <Form initial={empty} onSave={save} onCancel={() => setEditing(null)} />}
        {products.map((p) => editing === p.id ? <Form key={p.id} initial={p} onSave={save} onCancel={() => setEditing(null)} /> : (
          <div key={p.id} className="glass rounded-2xl p-4 flex flex-wrap items-center gap-3 justify-between">
            <div><p className="font-semibold">{p.name}</p><p className="text-xs text-steel">{p.category} · Puliti {money(p.pricePuliti)} · Sporchi {money(p.priceSporchi)} · {p.payment}</p></div>
            <div className="flex items-center gap-2">
              <button onClick={() => toggle(p)} className={`rounded-md px-3 py-1.5 text-xs font-extrabold ${p.available ? "bg-emerald-500 text-black" : "bg-red-600 text-white"}`}>{p.available ? "DISPONIBILE" : "ESAURITO"}</button>
              <button onClick={() => setEditing(p.id)} aria-label="Modifica" className="btn btn-ghost !p-2"><Pencil size={15} /></button>
              <button onClick={() => del(p)} aria-label="Elimina" className="btn btn-ghost !p-2 hover:!border-red-500"><Trash2 size={15} /></button>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-8 text-xs text-steel">I prodotti sono salvati nel localStorage di questo browser. Per condividerli con tutti i visitatori collega Supabase in src/lib/store.tsx.</p>
    </main>
  );
}
