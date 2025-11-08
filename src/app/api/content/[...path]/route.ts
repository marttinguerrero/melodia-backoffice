// src/app/api/content/[...path]/route.ts
import { NextResponse } from "next/server";

// Base de la Content API (prod o local)
const BASE =
  process.env.CONTENT_API_BASE_URL ??
  process.env.NEXT_PUBLIC_CONTENT_API_BASE ??
  "https://x9zwj5kon6.execute-api.us-east-2.amazonaws.com/content-api";

export const runtime = "nodejs";

// Une base + path sin duplicar barras
function joinUrl(base: string, tail: string, search: string): string {
  const b = base.replace(/\/$/, "");
  const t = tail.replace(/^\//, "");
  return `${b}/${t}${search}`;
}

// Agrega slash al final en colecciones (songs, playlists) para evitar 307 de FastAPI
function withTrailingSlashIfCollection(tail: string): string {
  if (!tail || tail.endsWith("/")) return tail;
  if (!tail.includes("/")) return `${tail}/`; // colecciones de un segmento
  return tail; // detalle (songs/ID) no agrega slash
}

// Lee una cookie específica desde el header Cookie
function readCookie(raw: string | null, name: string): string | null {
  if (!raw) return null;
  const m = raw.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : null;
}

async function forward(req: Request, segments: string[]) {
  const tail = withTrailingSlashIfCollection((segments ?? []).join("/"));
  const url = joinUrl(BASE, tail, new URL(req.url).search);

  const headers = new Headers(req.headers);
  // Limpieza hop-by-hop
  headers.delete("connection");
  headers.delete("content-length");

  // Inyectar Authorization desde cookie bo_token si no vino explícito
  if (!headers.has("authorization")) {
    const token = readCookie(headers.get("cookie"), "bo_token");
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }
  }

  // Encabezados "forwarded" para que FastAPI no arme redirects raros
  const target = new URL(BASE);
  headers.set("x-forwarded-host", target.host);
  headers.set("x-forwarded-proto", target.protocol.replace(":", ""));

  // Log útil (safe): muestra prefijo del token si existe
  const auth = headers.get("authorization");
  console.log(
    "[content-proxy] →",
    url,
    auth ? `(auth: ${auth.slice(0, 18)}…)` : "(sin Authorization)"
  );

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
