import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const UPSTREAM_BASE =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

type BackofficeUser = {
  id: number;
  username: string;
  email: string;
  created_at?: string;
  updated_at?: string;
};

type LoginResp = {
  message: string;
  token: string;
  user: BackofficeUser;
};

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { email, password } = (await req.json()) as { email: string; password: string };

  // Llamamos al login real de la GO API
  const upstream = await fetch(`${UPSTREAM_BASE}/backoffice/users/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  if (!upstream.ok) {
    const txt = await upstream.text().catch(() => "");
    return NextResponse.json(
      { error: "login_failed", detail: txt || upstream.statusText },
      { status: 401 }
    );
  }

  const data = (await upstream.json()) as LoginResp;

  const jar = await cookies(); // Next 15
  const secure = process.env.NODE_ENV === "production";
  const maxAge = 60 * 60 * 8; // 8 horas

  // Seteamos cookies que el proxy /api/go va a usar para inyectar Authorization
  jar.set("bo_token", data.token, {
    httpOnly: false, // si querés hacerla httpOnly=true, mantené el proxy del lado server (ya lo está)
    sameSite: "lax",
    secure,
    path: "/",
    maxAge,
  });

  jar.set("bo_user", JSON.stringify(data.user), {
    httpOnly: false,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge,
  });

  console.log("[auth/login][server] token prefix:", data.token.slice(0, 18) + "…");
  console.log("[auth/login][server] bo_token set?:", Boolean(jar.get("bo_token")?.value));

  // Respondemos al cliente sólo con el user (evitamos devolver el token por body)
  return NextResponse.json({ message: "ok", user: data.user }, { status: 200 });
}
