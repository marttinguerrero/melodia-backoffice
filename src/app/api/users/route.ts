import { NextResponse } from "next/server";

export async function GET() {
  const base = process.env.NEXT_PUBLIC_API_BASE || "https://jsonplaceholder.typicode.com";
  const res = await fetch(`${base}/users`, { cache: "no-store" });

  if (!res.ok) {
    return NextResponse.json({ error: "Upstream failed" }, { status: 502 });
  }
  const data = await res.json();
  return NextResponse.json(data);
}
