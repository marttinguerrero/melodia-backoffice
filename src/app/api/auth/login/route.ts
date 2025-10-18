// src/app/api/auth/login/route.ts
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const GO_BASE =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

type LoginPayload = {
  email: string;
  password: string;
};

type GoUser = {
  id: string | number;
  username: string;
  email: string;
  created_at: string;
  updated_at: string;
};

type GoLoginSuccess = {
  message: string;
  token: string;
  user: GoUser;
};

type GoErrorPayload = {
  error?: string;
  message?: string;
  details?: string;
};

// Type guard para el body del request
function isLoginPayload(x: unknown): x is LoginPayload {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return typeof o.email === "string" && typeof o.password === "string";
}

// Type guard para la respuesta exitosa del GO API
function isGoLoginSuccess(x: unknown): x is GoLoginSuccess {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.message === "string" &&
    typeof o.token === "string" &&
    typeof o.user === "object" &&
    o.user !== null
  );
}

export async function POST(req: Request) {
  // 1) Parsear y validar el body del login
  let bodyUnknown: unknown;
  try {
    bodyUnknown = await req.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json", message: "Cuerpo de solicitud inválido" },
      { status: 400 }
    );
  }

  if (!isLoginPayload(bodyUnknown)) {
    return NextResponse.json(
      { error: "invalid_payload", message: "Se requieren email y password" },
      { status: 400 }
    );
  }
  const payload: LoginPayload = bodyUnknown;

  // 2) Hacer login contra la GO API
  const url = `${GO_BASE.replace(/\/$/, "")}/backoffice/users/login`;

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (err) {
    const details = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "upstream_unreachable", details },
      { status: 502 }
    );
  }

  // 3) Leer la respuesta como texto y luego parsear a unknown para validar
  const text = await upstreamRes.text();
  let parsedUnknown: unknown;
  try {
    parsedUnknown = text.length ? (JSON.parse(text) as unknown) : {};
  } catch {
    return NextResponse.json(
      { error: "upstream_non_json", body: text },
      { status: 502 }
    );
  }

  if (!upstreamRes.ok) {
    const errPayload = parsedUnknown as GoErrorPayload;
    const message =
      errPayload.error ?? errPayload.message ?? `HTTP ${upstreamRes.status}`;
    return NextResponse.json(
      { error: "login_failed", message, details: errPayload.details },
      { status: upstreamRes.status }
    );
  }

  // 4) Validar shape de éxito y setear cookie httpOnly con el token
  if (!isGoLoginSuccess(parsedUnknown)) {
    return NextResponse.json(
      { error: "unexpected_upstream_shape", body: parsedUnknown },
      { status: 502 }
    );
  }

  const success = parsedUnknown;
  const res = NextResponse.json<GoLoginSuccess>(success, {
    status: 200,
    headers: { "cache-control": "no-store" },
  });

  // Cookie con el JWT (la leerá tu proxy /api/go para inyectar Authorization)
  res.cookies.set("bo_token", success.token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8, // 8 horas
  });

  return res;
}
