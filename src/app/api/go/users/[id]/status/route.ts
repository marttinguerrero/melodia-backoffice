// src/app/api/go/users/[id]/status/route.ts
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

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.text();
    const auth = await getAuthHeader();

    const r = await fetch(
      `${getBase()}/users/${encodeURIComponent(id)}/status`,
      {
        method: "PATCH",
        headers: {
          Authorization: auth,
          "content-type": req.headers.get("content-type") || "application/json",
        },
        body,
      }
    );

    const ct = r.headers.get("content-type") || "";
    if (ct.includes("application/json")) {
      const data = await r.json().catch(() => ({}));
      return NextResponse.json(data, { status: r.status });
    }
    const buf = await r.arrayBuffer();
    const out = new NextResponse(buf, { status: r.status });
    if (ct) out.headers.set("content-type", ct);
    return out;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "internal error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
