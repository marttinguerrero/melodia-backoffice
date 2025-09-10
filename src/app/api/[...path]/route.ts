import { NextResponse } from "next/server";

const BASE = process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:3000";

async function forward(req: Request, path: string) {
  const url = `${BASE}/${path}`;
  const method = req.method;
  const headers = new Headers(req.headers);
  headers.delete("host");

  const body = method === "GET" || method === "HEAD" ? undefined : await req.text();

  const res = await fetch(url, { method, headers, body, cache: "no-store" });
  const text = await res.text();
  return new NextResponse(text, { status: res.status, headers: res.headers });
}

type Params = { path?: string[] };

export async function GET(req: Request, ctx: { params: Promise<Params> }) {
  const { path = [] } = await ctx.params;
  if (path.length === 0) return NextResponse.json({ ok: true });
  return forward(req, path.join("/"));
}
export async function POST(req: Request, ctx: { params: Promise<Params> }) {
  const { path = [] } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function PUT(req: Request, ctx: { params: Promise<Params> }) {
  const { path = [] } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function PATCH(req: Request, ctx: { params: Promise<Params> }) {
  const { path = [] } = await ctx.params;
  return forward(req, path.join("/"));
}
export async function DELETE(req: Request, ctx: { params: Promise<Params> }) {
  const { path = [] } = await ctx.params;
  return forward(req, path.join("/"));
}
