import { NextResponse } from "next/server";

const BASE =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

export const runtime = "nodejs";

/* =======================
   Tipos bien definidos
   ======================= */
type LoginBody = {
  username: string;
  password: string;
};

type UpstreamUser = {
  id: number | string;
  username: string;
  email: string;
  created_at?: string;
  updated_at?: string;
  // campos adicionales que no usamos explícitamente
  [k: string]: unknown;
};

type UpstreamLoginOk = {
  message?: string;
  token: string;
  user: UpstreamUser;
};

type UpstreamError = {
  error?: string;
  message?: string;
  [k: string]: unknown;
};

function join(base: string, path: string): string {
  return `${base.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}

/** Parseo defensivo sin usar `any` */
async function readJsonSafe<T = unknown>(res: Response): Promise<T | null> {
  const txt = await res.text();
  if (!txt) return null;
  try {
    return JSON.parse(txt) as T;
  } catch {
    return null;
  }
}

export async function POST(req: Request): Promise<Response> {
  let body: LoginBody;
  try {
    body = (await req.json()) as LoginBody;
  } catch {
    return NextResponse.json(
      { error: "invalid_json", message: "Cuerpo inválido" },
      { status: 400 }
    );
  }

  if (!body?.username || !body?.password) {
    return NextResponse.json(
      { error: "missing_credentials", message: "Faltan credenciales" },
      { status: 400 }
    );
  }

  const url = join(BASE, "/auth/login");

  const upstream = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  const data = await readJsonSafe<UpstreamLoginOk | UpstreamError>(upstream);

  if (!upstream.ok) {
    return NextResponse.json(
      {
        error: "login_failed",
        status: upstream.status,
        details: data ?? { message: "Upstream sin cuerpo" },
      },
      { status: upstream.status }
    );
  }

  // Validamos que venga el token
  const token =
    data && typeof (data as UpstreamLoginOk).token === "string"
      ? (data as UpstreamLoginOk).token
      : null;

  if (!token) {
    return NextResponse.json(
      {
        error: "missing_token",
        message: "El login upstream no devolvió token",
      },
      { status: 502 }
    );
  }

  // Seteamos cookie HttpOnly con el JWT
  const res = NextResponse.json(
    data ?? { message: "Login successful" }, // devolvemos lo que vino del upstream
    { status: 200 }
  );

  res.cookies.set("bo_token", token, {
    httpOnly: true,
    secure: true,          // en local sobre HTTP no molesta; en prod es necesario
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8,   // 8 horas
  });

  return res;
}
