"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import type { CartLine, Currency, Product } from "./types";
import { SEED_PRODUCTS } from "./products";

/**
 * STORAGE LAYER: oggi usa localStorage (i cambi dell'admin restano nel TUO browser).
 * Per renderli visibili a tutti i visitatori: sostituisci loadProducts/saveProducts con
 * fetch verso API Routes (es. /api/products) collegate a Supabase (tabella `products`).
 */
const KEY = "sk_products_v1";
const loadProducts = (): Product[] => {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as Product[]; } catch {}
  return SEED_PRODUCTS;
};
const saveProducts = (p: Product[]) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {} };

interface Ctx {
  products: Product[]; setProducts: (p: Product[]) => void;
  cart: CartLine[]; add: (p: Product) => void; remove: (id: string) => void;
  setQty: (id: string, q: number) => void; setPay: (id: string, c: Currency) => void; clear: () => void;
  count: number; open: boolean; setOpen: (o: boolean) => void; ready: boolean;
}
const StoreCtx = createContext<Ctx | null>(null);
export const useStore = () => { const c = useContext(StoreCtx); if (!c) throw new Error("StoreProvider mancante"); return c; };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setP] = useState<Product[]>(SEED_PRODUCTS);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => { setP(loadProducts()); setReady(true); }, []);
  const setProducts = useCallback((p: Product[]) => { setP(p); saveProducts(p); }, []);
  const add = useCallback((p: Product) => {
    const pay: Currency = p.payment === "sporchi" ? "sporchi" : "puliti";
    setCart((c) => c.some((l) => l.id === p.id) ? c.map((l) => l.id === p.id ? { ...l, qty: l.qty + 1 } : l) : [...c, { id: p.id, qty: 1, pay }]);
    setOpen(true);
  }, []);
  const remove = (id: string) => setCart((c) => c.filter((l) => l.id !== id));
  const setQty = (id: string, q: number) => setCart((c) => q <= 0 ? c.filter((l) => l.id !== id) : c.map((l) => l.id === id ? { ...l, qty: q } : l));
  const setPay = (id: string, pay: Currency) => setCart((c) => c.map((l) => l.id === id ? { ...l, pay } : l));
  const clear = () => setCart([]);
  const count = useMemo(() => cart.reduce((n, l) => n + l.qty, 0), [cart]);
  return <StoreCtx.Provider value={{ products, setProducts, cart, add, remove, setQty, setPay, clear, count, open, setOpen, ready }}>{children}</StoreCtx.Provider>;
}
