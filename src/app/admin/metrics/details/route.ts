// src/app/api/go/backoffice/metrics/details/route.ts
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

export async function GET(req: NextRequest) {
  const base = getBase();

  const cookieStore = await cookies(); // 👈 async
  const token = cookieStore.get("bo_token")?.value ?? "";
  if (!token) {
    return NextResponse.json({ error: "missing backoffice token" }, { status: 401 });
  }

  // Reenviamos el período a details también (para que cambie la serie/trend)
  const incoming = new URL(req.url);
  const period = incoming.searchParams.get("period") ?? "monthly";
  const url = `${base}/backoffice/metrics/details?period=${encodeURIComponent(period)}`;

  console.log(`[metrics/details] → ${url}`);

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 30000);

  try {
    const r = await fetch(url, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      signal: ctrl.signal,
    });
    if (!r.ok) {
      const msg = await r.text().catch(() => "");
      return NextResponse.json(
        { error: `upstream ${r.status}`, details: msg || "user-api error" },
        { status: 500 }
      );
    }
    const data = await r.json();
    return NextResponse.json(data, { status: 200 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "fetch failed";
    return NextResponse.json({ error: msg }, { status: 500 });
  } finally {
    clearTimeout(timeout);
  }
}
