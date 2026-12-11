import { NextResponse } from "next/server";

export const runtime = "nodejs";
interface Item { name: string; qty: number; pay: "puliti" | "sporchi"; unit: number }
interface Body { nome: string; discord: string; telefono: string; note?: string; items: Item[]; totalPuliti: number; totalSporchi: number }
const $ = (n: number) => "$" + Number(n).toLocaleString("it-IT");
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export async function POST(req: Request) {
  const url = process.env.DISCORD_WEBHOOK_URL;
  if (!url) return NextResponse.json({ error: "Webhook Discord non configurato (DISCORD_WEBHOOK_URL)." }, { status: 500 });
  let b: Body;
  try { b = (await req.json()) as Body; } catch { return NextResponse.json({ error: "Richiesta non valida." }, { status: 400 }); }
  if (!b.nome?.trim() || !b.discord?.trim() || !b.telefono?.trim() || !Array.isArray(b.items) || b.items.length === 0)
    return NextResponse.json({ error: "Compila tutti i campi obbligatori." }, { status: 400 });

  const orderId = "SK-" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
  const list = b.items.map((i) => `• **${cut(i.name, 60)}** x${i.qty} — ${$(i.unit * i.qty)} (${i.pay === "puliti" ? "Puliti" : "Sporchi"})`).join("\n");

  const embed = {
    title: "🛒 NUOVO ORDINE — BLACK MARKET",
    description: `ID ordine: \`${orderId}\``,
    color: 9133302, // #8B5CF6
    fields: [
      { name: "👤 Nome IC", value: cut(b.nome, 200), inline: true },
      { name: "💬 Discord", value: cut(b.discord, 100), inline: true },
      { name: "📱 Telefono IC", value: cut(b.telefono, 50), inline: true },
      { name: "📦 Articoli", value: cut(list, 1024) },
      { name: "💵 Totale Puliti", value: $(b.totalPuliti), inline: true },
      { name: "🩸 Totale Sporchi", value: $(b.totalSporchi), inline: true },
      { name: "📝 Note", value: cut(b.note?.trim() || "Nessuna", 1024) },
    ],
    footer: { text: "Street Kings • Lemon City" },
    timestamp: new Date().toISOString(),
  };

  /**
   * BOT DISCORD (ticket automatico): invece del webhook, usa un bot (discord.js o REST API) con
   * POST https://discord.com/api/v10/guilds/{GUILD_ID}/channels  (type 0, parent_id = categoria ticket,
   * permission_overwrites per @everyone deny e per lo staff allow), poi invia l'embed nel nuovo canale
   * con POST /channels/{channel.id}/messages usando l'header "Authorization: Bot <DISCORD_BOT_TOKEN>".
   */
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username: "Street Kings Market", embeds: [embed] }) });
  if (!r.ok) return NextResponse.json({ error: "Invio a Discord fallito. Riprova." }, { status: 502 });
  return NextResponse.json({ ok: true, orderId });
}
