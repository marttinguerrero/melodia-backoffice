import { NextResponse } from "next/server";

// Acepta varios nombres de env, usa el primero definido
const BASE =
  process.env.CONTENT_API_BASE ??
  process.env.CONTENT_API_BASE_URL ??
  process.env.NEXT_PUBLIC_CONTENT_API_BASE ??
  "http://content-api:8080";

export const runtime = "nodejs";

// Normaliza path y agrega la barra final para colecciones (evita 307 de FastAPI)
function buildUrl(base: string, tail: string, search: string) {
  const needsSlash = tail.length > 0 && !tail.includes("/");
  const normalized = needsSlash ? `${tail}/` : tail;
  return `${base.replace(/\/$/, "")}/${normalized}${search}`;
}

async function forward(req: Request, path: string[]) {
  const tail = path?.length ? path.join("/") : "";
  const url = buildUrl(BASE, tail, new URL(req.url).search);

  console.log("[content-proxy] BASE =", BASE, "→", url);

  const bodyAllowed = req.method !== "GET" && req.method !== "HEAD";
  const body = bodyAllowed ? await req.text() : undefined;

  const headers = new Headers(req.headers);
  headers.delete("host");
  headers.delete("connection");
  headers.delete("content-length");

  try {
    const upstream = await fetch(url, {
      method: req.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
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
    console.error("[content-proxy] fetch failed:", e);
    return NextResponse.json(
      { error: "proxy_failed", base: BASE, path: tail, details: String(e) },
      { status: 502 }
    );
  }
}

// En Next 15, params es Promise
type ParamsPromise = Promise<{ path: string[] }>;

export async function GET(req: Request, ctx: { params: ParamsPromise }) {
  const { path = [] } = await ctx.params;
  return forward(req, path);
}
export const POST = GET;
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;
