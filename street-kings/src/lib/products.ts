import type { Product } from "./types";
export const SEED_PRODUCTS: Product[] = [
  { id: "p1", name: "Flipper Targa", category: "Gadget Illegali", description: "Oscuratore automatico della targa. Un tocco e per le pattuglie sei un fantasma.", pricePuliti: 0, priceSporchi: 18000, payment: "sporchi", available: true },
  { id: "p2", name: "Kit NOS", category: "Performance & Tuning", description: "Protossido d'azoto con iniezione diretta. Per quando il rettilineo non basta.", pricePuliti: 12000, priceSporchi: 15000, payment: "entrambi", available: true },
  { id: "p3", name: "Centralina Antilag", category: "Performance & Tuning", description: "Pops & bangs e turbo sempre in pressione. Si sente da tre isolati.", pricePuliti: 9500, priceSporchi: 11000, payment: "entrambi", available: true },
  { id: "p4", name: "Kit Drift Pro", category: "Performance & Tuning", description: "Angolo di sterzata esteso e sospensioni rigide per traversi infiniti.", pricePuliti: 14000, priceSporchi: 0, payment: "puliti", available: false },
  { id: "p5", name: "Auto Elaborata / Import", category: "Veicoli", description: "Slot veicolo custom: scegli il modello, noi lo importiamo e lo elaboriamo.", pricePuliti: 85000, priceSporchi: 95000, payment: "entrambi", available: true },
];
