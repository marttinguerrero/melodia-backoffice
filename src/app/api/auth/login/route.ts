import { NextResponse } from "next/server";

// Endpoint público de login de tu Go API (puede ser el proxy /api/go o el ALB)
const GO_LOGIN_URL =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.text();

  const res = await fetch(`${GO_LOGIN_URL.replace(/\/$/, "")}/backoffice/users/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    cache: "no-store",
  });

  const text = await res.text();
  let data: any;
  try {
    data = JSON.parse(text);
  } catch {
    return new NextResponse(text, { status: res.status });
  }

  if (!res.ok) {
    return NextResponse.json(data, { status: res.status });
  }

  // Espera un JSON { message, token, user }
  const token: string | undefined = data?.token;
  const resp = NextResponse.json(data, { status: 200 });

  // Cookie HttpOnly para que el proxy pueda leerla y armar Authorization
  if (token) {
    const prod = process.env.NODE_ENV === "production";
    resp.cookies.set("bo_token", token, {
      httpOnly: true,
      secure: prod,         // true en prod (HTTPS), false en local
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 días
    });
  }

  // (Opcional) cookie no-httpOnly para mostrar el usuario en UI
  if (data?.user) {
    resp.cookies.set("bo_user", JSON.stringify(data.user), {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  return resp;
}
