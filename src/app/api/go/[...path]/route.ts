// src/app/api/go/[...path]/route.ts
import { NextResponse } from "next/server";

const BASE =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

const COOKIE_NAME = "bo_token";

export const runtime = "nodejs";

function joinUrl(base: string, path: string) {
  return `${base.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}

function readTokenFromCookie(req: Request): string | undefined {
  const cookieHeader = req.headers.get("cookie") ?? "";
  // parseo simple
  const parts = cookieHeader.split(/;\s*/);
  for (const p of parts) {
    const [k, ...rest] = p.split("=");
    if (k === COOKIE_NAME) return decodeURIComponent(rest.join("="));
  }
  return undefined;
}

async function forward(req: Request, path: string) {
  const url = joinUrl(BASE, path);

  const bodyAllowed = req.method !== "GET" && req.method !== "HEAD";
  const body = bodyAllowed ? await req.text() : undefined;

  const headers = new Headers(req.headers);
  headers.delete("host");
  headers.delete("connection");
  headers.delete("content-length");

  // Si no vino Authorization, lo agregamos desde la cookie
  if (!headers.has("authorization")) {
    const token = readTokenFromCookie(req);
    if (token) headers.set("authorization", `Bearer ${token}`);
  }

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
    return NextResponse.json(
      { error: "proxy_failed", base: BASE, path, details: String(e) },
      { status: 502 },
    );
  }
}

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
