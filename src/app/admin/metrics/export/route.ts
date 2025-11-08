// src/app/api/backoffice/metrics/export/route.ts
import { NextRequest, NextResponse } from "next/server";

const USER_API_BASE = process.env.USER_API_BASE ?? "http://user-api:8080";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") ?? "users";
    const token = req.cookies.get("bo_token")?.value;
    if (!token) {
      return NextResponse.json({ error: "Missing token" }, { status: 401 });
    }

    const r = await fetch(`${USER_API_BASE}/backoffice/metrics/export?type=${encodeURIComponent(type)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!r.ok) {
      const txt = await r.text().catch(() => "");
      return NextResponse.json({ error: `HTTP ${r.status}${txt ? ` - ${txt}` : ""}` }, { status: r.status });
    }

    const buf = await r.arrayBuffer();
    const res = new NextResponse(buf, { status: 200 });
    res.headers.set("Content-Type", "text/csv");
    res.headers.set(
      "Content-Disposition",
      r.headers.get("content-disposition") ?? "attachment; filename=export.csv"
    );
    return res;
  } catch {
    return NextResponse.json({ error: "Upstream unavailable" }, { status: 502 });
  }
}
