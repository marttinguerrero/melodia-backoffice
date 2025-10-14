import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export type SessionUser = {
  id: number;
  email: string;
  username: string;
  created_at?: string;
  updated_at?: string;
};

// POST /api/session  -> guarda sesión en cookie httpOnly
export async function POST(req: Request) {
  const { user } = (await req.json()) as { user: SessionUser };
  const value = Buffer.from(JSON.stringify(user)).toString("base64");

  const res = NextResponse.json({ ok: true });
  // Seteamos la cookie en la respuesta
  res.cookies.set({
    name: "bo_user",
    value,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 horas
  });
  return res;
}

// GET /api/session  -> devuelve el usuario en sesión (o null)
export async function GET() {
  const store = await cookies(); // 👈 ahora sí await
  const raw = store.get("bo_user")?.value;
  const user = raw ? (JSON.parse(Buffer.from(raw, "base64").toString("utf8")) as SessionUser) : null;
  return NextResponse.json({ user });
}

// DELETE /api/session  -> borra la cookie de sesión
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete("bo_user"); // 👈 borrar desde la respuesta
  return res;
}
