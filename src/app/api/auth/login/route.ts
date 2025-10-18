// /src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server";

type LoginBody = { email: string; password: string };
type UpstreamLoginOk = {
  message?: string;
  token: string;
  user: {
    id: number | string;
    username: string;
    email: string;
    created_at?: string;
    updated_at?: string;
  };
};

const GO =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  // 1) Leer credenciales del body
  const { email, password } = (await req.json()) as LoginBody;

  // 2) Reenviar al endpoint real de login de la User API
  const upstream = await fetch(`${GO}/backoffice/users/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  const raw = await upstream.text();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return NextResponse.json(
      { error: "invalid_upstream_response", raw },
      { status: 502 }
    );
  }

  if (!upstream.ok) {
    // Propagar error del backend (401, 400, etc.)
    return NextResponse.json(data, { status: upstream.status });
  }

  const ok = data as UpstreamLoginOk;
  if (!ok?.token) {
    return NextResponse.json(
      { error: "missing_token_in_login_response" },
      { status: 502 }
    );
  }

  // 3) Construir respuesta y setear cookies en el RESPONSE (no en cookies())
  const res = NextResponse.json({ message: "ok" });

  const secure =
    process.env.NODE_ENV === "production" || !!process.env.VERCEL_URL;
  const maxAge = 60 * 60 * 8; // 8 horas

  // Cookie HTTP-only con el JWT para que el proxy /api/go lo pueda inyectar
  res.cookies.set("bo_token", ok.token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge,
  });

  // Cookie visible por el cliente (opcional, para mostrar quién está logueado)
  res.cookies.set("bo_user", JSON.stringify(ok.user), {
    httpOnly: false,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge,
  });

  // Log enmascarado para debug (se ve en server logs)
  const masked = ok.token.length <= 12 ? ok.token : ok.token.slice(0, 12) + "…";
  console.log(`[auth/login] set bo_token (${masked}) for user=${ok.user.email}`);

  return res;
}
