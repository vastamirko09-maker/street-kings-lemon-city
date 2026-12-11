export type Category = "Veicoli" | "Performance & Tuning" | "Gadget Illegali";
export type Payment = "puliti" | "sporchi" | "entrambi";
export type Currency = "puliti" | "sporchi";
export interface Product {
  id: string; name: string; category: Category; description: string;
  pricePuliti: number; priceSporchi: number; payment: Payment; available: boolean; image?: string;
}
export interface CartLine { id: string; qty: number; pay: Currency }
export const CATEGORIES: Category[] = ["Veicoli", "Performance & Tuning", "Gadget Illegali"];
export const money = (n: number) => "$" + n.toLocaleString("it-IT");
