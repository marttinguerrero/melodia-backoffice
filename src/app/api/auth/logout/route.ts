import { NextResponse } from "next/server";
export const runtime = "nodejs";

export async function POST() {
  const resp = NextResponse.json({ ok: true });
  resp.cookies.set("bo_token", "", { httpOnly: true, path: "/", maxAge: 0 });
  resp.cookies.set("bo_user", "", { httpOnly: false, path: "/", maxAge: 0 });
  return resp;
}