import { NextResponse } from "next/server";

const BASE =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";

const DEBUG = process.env.DEBUG_GO_PROXY === "1";
const FORCE_JWT = process.env.DEBUG_FORCE_JWT || "";

function joinUrl(base: string, path: string) {
  return `${base.replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}
function getBoTokenFromCookie(req: Request): string | null {
  const cookie = req.headers.get("cookie") ?? "";
  const m = cookie.match(/(?:^|;\s*)bo_token=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}
function mask(tok?: string | null) {
  if (!tok) return "(none)";
  return tok.length <= 12 ? tok : tok.slice(0, 12) + "…";
}

async function forward(req: Request, path: string) {
  const url = joinUrl(BASE, path);
  const headers = new Headers(req.headers);
  headers.delete("host");
  headers.delete("connection");
  headers.delete("content-length");

  let auth = headers.get("authorization");
  if (!auth) {
    const tok = getBoTokenFromCookie(req);
    if (tok) {
      auth = `Bearer ${tok}`;
      headers.set("authorization", auth);
      if (DEBUG) {
        console.log(
          `[go-proxy] inject from cookie → Authorization: ${mask(auth)}`
        );
      }
    }
  }
  if (!headers.get("authorization") && FORCE_JWT) {
    headers.set("authorization", `Bearer ${FORCE_JWT}`);
    if (DEBUG) {
      console.log(
        `[go-proxy] DEBUG_FORCE_JWT used → Authorization: ${mask(
          `Bearer ${FORCE_JWT}`
        )}`
      );
    }
  }

  const bodyAllowed = req.method !== "GET" && req.method !== "HEAD";
  const body = bodyAllowed ? await req.text() : undefined;

  if (DEBUG) {
    console.log(
      `[go-proxy] BASE=${BASE} → ${url} | method=${req.method} | hasAuth=${
        !!headers.get("authorization")
      }`
    );
  }

  const upstream = await fetch(url, {
    method: req.method,
    headers,
    body,
    cache: "no-store",
  });

  const text = await upstream.text();
  const resp = new NextResponse(text, {
    status: upstream.status,
    headers: {
      "content-type":
        upstream.headers.get("content-type") ?? "application/json; charset=utf-8",
    },
  });
  const authUsed = headers.get("authorization");
  if (authUsed) resp.headers.set("x-proxy-auth-prefix", mask(authUsed));
  return resp;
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

export const runtime = "nodejs";
