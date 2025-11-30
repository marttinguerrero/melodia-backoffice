export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

function getBase(): string {
  const envBase =
    process.env.CONTENT_API_BASE ||
    process.env.GO_API_BASE ||
    "http://content-api:8080";
  return envBase.replace(/\/+$/, "");
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ artistId: string }> }
) {
  const { artistId } = await ctx.params;
  const base = getBase();

  const token = (await cookies()).get("bo_token")?.value ?? "";
  if (!token) return NextResponse.json({ error: "missing backoffice token" }, { status: 401 });

  const url = new URL(`${base}/metrics/artists/${encodeURIComponent(artistId)}/top-markets`);

  const sp = req.nextUrl.searchParams;
  for (const k of ["limit", "start_date", "end_date"]) {
    const v = sp.get(k);
    if (v) url.searchParams.set(k, v);
  }

  console.log(`[Artist Top Markets] Fetching: ${url.toString()}`);

  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 30000);

  try {
    const r = await fetch(url.toString(), {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      signal: ctrl.signal,
    });

    console.log(`[Artist Top Markets] Response status: ${r.status}`);

    if (!r.ok) {
      const msg = await r.text().catch(() => "");
      console.error(`[Artist Top Markets] Error response: ${msg}`);
      return NextResponse.json({ error: `upstream ${r.status}`, details: msg }, { status: 500 });
    }

    const data = await r.json();
    console.log(`[Artist Top Markets] Response data:`, JSON.stringify(data, null, 2));
    return NextResponse.json(data, { status: 200 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "fetch failed";
    console.error(`[Artist Top Markets] Exception:`, e);
    return NextResponse.json({ error: msg }, { status: 500 });
  } finally {
    clearTimeout(timeout);
  }
}
