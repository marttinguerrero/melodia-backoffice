// src/app/api/auth/login/route.ts
import { NextResponse } from "next/server";

const BASE =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

export const runtime = "nodejs";

type LoginBody = { email: string; password: string };

type UpstreamLoginOk = {
  message?: string;
  token: string;
  user?: unknown;
};

export async function POST(req: Request): Promise<Response> {
  const { email, password } = (await req.json()) as LoginBody;

  const upstream = await fetch(`${BASE}/backoffice/users/login`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  const text = await upstream.text();
  if (!upstream.ok) {
    return new NextResponse(text || "Login failed", { status: upstream.status });
  }

  const data: UpstreamLoginOk = JSON.parse(text);
  const token = data.token;

  if (!token) {
    return NextResponse.json(
      { error: "missing_token_from_upstream" },
      { status: 502 }
    );
  }

  const res = NextResponse.json(
    { message: data.message ?? "Login successful", user: data.user ?? null },
    { status: 200 }
  );

  // Guarda el JWT como cookie HttpOnly
  res.cookies.set({
    name: "bo_token",
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7, // 7 días
  });

  return res;
}
