import { NextResponse } from "next/server";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return NextResponse.json({ error: "ADMIN_PASSWORD non configurata." }, { status: 500 });
  const { password } = (await req.json().catch(() => ({}))) as { password?: string };
  if (password !== expected) return NextResponse.json({ error: "Password errata." }, { status: 401 });
  return NextResponse.json({ ok: true });
}
