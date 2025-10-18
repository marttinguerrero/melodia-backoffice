// /src/app/api/go/[...path]/route.ts
import { NextResponse } from "next/server";

const BASE =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

export const runtime = "nodejs";

function joinUrl(base: string, path: string): string {
  return `${base.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}

function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  const parts = header.split(/; */);
  for (const p of parts) {
    const eq = p.indexOf("=");
    if (eq === -1) continue;
    const k = p.slice(0, eq).trim();
    const v = p.slice(eq + 1);
    if (k === name) return decodeURIComponent(v);
  }
  return null;
}

async function forward(req: Request, path: string): Promise<Response> {
  const url = joinUrl(BASE, path);

  // Copiamos headers originales
  const headers = new Headers(req.headers);
  headers.delete("host");
  headers.delete("connection");
  headers.delete("content-length");

  // Inyectar Authorization si no vino y tenemos cookie bo_token
  const hasAuth = !!headers.get("authorization");
  const token = readCookie(headers.get("cookie"), "bo_token");
  if (!hasAuth && token && token.length > 0) {
    headers.set("authorization", `Bearer ${token}`);
  }

  // Logs útiles (enmascarados)
  const authForLog = headers.get("authorization");
  const masked =
    authForLog && authForLog.startsWith("Bearer ")
      ? `Bearer ${authForLog.slice(7, 19)}…`
      : String(authForLog);

  // eslint-disable-next-line no-console
  console.log("[go-proxy] BASE =", BASE, "→", url, "| auth:", masked ?? "none");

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
    // eslint-disable-next-line no-console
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
