// src/app/api/go/users/[id]/route.ts
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

function getBase(): string {
  const envBase =
    process.env.USER_API_BASE ||
    process.env.GO_API_BASE ||
    "http://user-api:8080";
  return envBase.replace(/\/+$/, "");
}

async function getAuthHeader(): Promise<string> {
  const cookieStore = await cookies();
  const token = cookieStore.get("bo_token")?.value ?? "";
  if (!token) throw new Error("missing backoffice token");
  return `Bearer ${token}`;
}

async function forward(
  url: string,
  init: RequestInit = {}
): Promise<NextResponse> {
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 10_000);

  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    // si es JSON, devolvemos como JSON; si no, devolvemos tal cual el body
    const ct = res.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const data = await res.json().catch(() => ({}));
      return NextResponse.json(data, { status: res.status });
    }
    const buf = await res.arrayBuffer();
    const out = new NextResponse(buf, { status: res.status });
    // copy headers útiles
    if (ct) out.headers.set("content-type", ct);
    return out;
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const url = `${getBase()}/users/${encodeURIComponent(id)}`;
    const auth = await getAuthHeader();
    return forward(url, { headers: { Authorization: auth } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.text(); // passthrough
    const url = `${getBase()}/users/${encodeURIComponent(id)}`;
    const auth = await getAuthHeader();
    return forward(url, {
      method: "PUT",
      headers: {
        Authorization: auth,
        "content-type": req.headers.get("content-type") || "application/json",
      },
      body,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const url = `${getBase()}/users/${encodeURIComponent(id)}`;
    const auth = await getAuthHeader();
    return forward(url, {
      method: "DELETE",
      headers: { Authorization: auth },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
