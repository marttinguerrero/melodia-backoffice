import { NextRequest, NextResponse } from "next/server";

const BASE =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

export const runtime = "nodejs";

type ParamsPromise = Promise<{ path: string[] }>;

function joinUrl(base: string, path: string) {
  return `${base.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}

async function forward(req: NextRequest, path: string): Promise<Response> {
  const url = joinUrl(BASE, path);

  // 1) Cloná headers del request
  const headers = new Headers(req.headers);

  // 2) Limpiá hop-by-hop headers
  headers.delete("host");
  headers.delete("connection");
  headers.delete("content-length");

  // 3) Si NO viene Authorization explícito, inyectalo desde la cookie bo_token
  if (!headers.has("authorization")) {
    const token = req.cookies.get("bo_token")?.value;
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }
  }

  // 4) Body sólo si corresponde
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

    // Log útil para Datadog
    console.log("[go-proxy] BASE =", BASE, "→", url, "| auth?",
      headers.has("authorization"));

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

export async function GET(req: NextRequest, ctx: { params: ParamsPromise }) {
  const { path } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function POST(req: NextRequest, ctx: { params: ParamsPromise }) {
  const { path } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function PATCH(req: NextRequest, ctx: { params: ParamsPromise }) {
  const { path } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function PUT(req: NextRequest, ctx: { params: ParamsPromise }) {
  const { path } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function DELETE(req: NextRequest, ctx: { params: ParamsPromise }) {
  const { path } = await ctx.params;
  return forward(req, path.join("/"));
}
