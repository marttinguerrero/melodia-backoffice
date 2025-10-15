import type { NextRequest } from "next/server";

const TARGET =
  process.env.GO_API_BASE ??
  process.env.NEXT_PUBLIC_GO_API_BASE ??
  "http://localhost:8081";
export const dynamic = "force-dynamic";

// GET /api/content/** -> proxy a content-api
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ path?: string[] }> }
): Promise<Response> {
  const { path } = await context.params;

  const parts = path ?? [];
  let tail = parts.join("/");

  // La API de FastAPI redirige 307 si falta '/', normalizamos:
  if (parts.length === 1) tail += "/";

  const url = `${TARGET}/${tail}${req.nextUrl.search}`;

  const upstream = await fetch(url, {
    cache: "no-store",
    headers: { accept: "application/json" },
    redirect: "manual",
  });

  const body = await upstream.text();
  return new Response(body, {
    status: upstream.status,
    headers: {
      "content-type":
        upstream.headers.get("content-type") ?? "application/json",
    },
  });
}
