// src/app/api/go/[...path]/route.ts
import { NextResponse } from "next/server";

const BASE =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

export const runtime = "nodejs";

function joinUrl(base: string, path: string) {
  return `${base.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}

function readCookie(rawCookie: string | null, name: string): string | null {
  if (!rawCookie) return null;
  const m = rawCookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

async function forward(req: Request, path: string) {
  const url = joinUrl(BASE, path);

  // Clonamos headers y, si falta Authorization, lo armamos desde bo_token
  const headers = new Headers(req.headers);

  // Evitar hop-by-hop headers
  headers.delete("host");
  headers.delete("connection");
  headers.delete("content-length");

  if (!headers.has("authorization")) {
    const token = readCookie(headers.get("cookie"), "bo_token");
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }
  }

  // LOG útil para depurar (muestra solo 10 chars del token)
  const auth = headers.get("authorization");
  console.log(
    "[go-proxy] →",
    url,
    auth ? `(auth: ${auth.slice(0, 18)}… )` : "(sin Authorization)"
  );

  const bodyAllowed = req.method !== "GET" && req.method !== "HEAD";
  const body = bodyAllowed ? await req.text() : undefined;

  try {
    const upstream = await fetch(url, {
      method: req.method,
      headers,
      body,
      cache: "no-store",
    });

    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        "content-type":
          upstream.headers.get("content-type") ?? "application/json; charset=utf-8",
      },
    });
  } catch (e) {
    console.error("[go-proxy] fetch failed:", e);
    return NextResponse.json(
      { error: "proxy_failed", base: BASE, path, details: String(e) },
      { status: 502 }
    );
  }
}

// En Next 15, params es una Promise
type ParamsPromise = Promise<{ path: string[] }>;

export async function GET(req: Request, ctx: { params: ParamsPromise }) {
  const { path } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function POST(req: Request, ctx: { params: ParamsPromise }) {
  const { path } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function PATCH(req: Request, ctx: { params: ParamsPromise }) {
  const { path } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function PUT(req: Request, ctx: { params: ParamsPromise }) {
  const { path } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function DELETE(req: Request, ctx: { params: ParamsPromise }) {
  const { path } = await ctx.params;
  return forward(req, path.join("/"));
}
