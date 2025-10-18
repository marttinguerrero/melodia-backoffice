// src/app/api/content/[...path]/route.ts
import { NextResponse } from "next/server";

// Base remota (prod) o local (dev)
const BASE = process.env.CONTENT_API_BASE_URL ??
  "https://x9zwj5kon6.execute-api.us-east-2.amazonaws.com/content-api"

export const runtime = "nodejs";

// Une base + path sin duplicar barras
function joinUrl(base: string, tail: string, search: string) {
  const b = base.replace(/\/$/, "");
  const t = tail.replace(/^\//, "");
  return `${b}/${t}${search}`;
}

// Evita 307 de FastAPI agregando slash a recursos de colección
function withTrailingSlashIfCollection(tail: string) {
  // Si es vacío o ya termina en '/', lo dejamos
  if (!tail || tail.endsWith("/")) return tail;

  // Colecciones de 1 segmento (songs, playlists) -> agregar '/'
  if (!tail.includes("/")) return `${tail}/`;

  // Para rutas de detalle (songs/ID) no agregamos nada
  return tail;
}

async function forward(req: Request, segments: string[]) {
  const tail = withTrailingSlashIfCollection((segments ?? []).join("/"));
  const url = joinUrl(BASE, tail, new URL(req.url).search);

  // Encabezados "forwarded" para que FastAPI construya bien redirects absolutos si los hubiera
  const target = new URL(BASE);
  const headers = new Headers(req.headers);
  headers.set("host", target.host);
  headers.set("x-forwarded-host", target.host);
  headers.set("x-forwarded-proto", target.protocol.replace(":", ""));
  headers.delete("connection");
  headers.delete("content-length");

  const bodyAllowed = req.method !== "GET" && req.method !== "HEAD";
  const body = bodyAllowed ? await req.text() : undefined;

  try {
    const upstream = await fetch(url, {
      method: req.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual", // no seguir 307/308
    });

    const text = await upstream.text();

    return new NextResponse(text, {
      status: upstream.status,
      headers: {
        "content-type":
          upstream.headers.get("content-type") ??
          "application/json; charset=utf-8",
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: "proxy_failed", base: BASE, path: tail, details: String(e) },
      { status: 502 }
    );
  }
}

// Next 15: params es Promise
type ParamsPromise = Promise<{ path?: string[] }>;

export async function GET(req: Request, ctx: { params: ParamsPromise }) {
  const { path = [] } = await ctx.params;
  return forward(req, path);
}
export const POST = GET;
export const PUT = GET;
export const PATCH = GET;
export const DELETE = GET;
